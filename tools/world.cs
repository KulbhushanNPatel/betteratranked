// Reads Minecraft 1.16 worlds (read only) for tools/export-scenes.ps1. C# 5, so Windows PowerShell can compile it.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;

public static class World {
  // ---------- NBT ----------
  class In {
    readonly byte[] d; int p;
    public In(byte[] data) { d = data; }
    public byte B() { return d[p++]; }
    public int S() { int v = (d[p] << 8) | d[p + 1]; p += 2; return v; }
    public int I() { int v = (d[p] << 24) | (d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]; p += 4; return v; }
    public long L() { long h = (uint)I(); return (h << 32) | (uint)I(); }
    public string Str() { int n = S(); string s = Encoding.UTF8.GetString(d, p, n); p += n; return s; }
    public byte[] Bytes(int n) { var o = new byte[n]; Buffer.BlockCopy(d, p, o, 0, n); p += n; return o; }
    public void Skip(int n) { p += n; }
  }
  static object Tag(In r, int type) {
    switch (type) {
      case 1: return (int)(sbyte)r.B();
      case 2: return (int)(short)r.S();
      case 3: return r.I();
      case 4: return r.L();
      case 5: r.Skip(4); return 0;
      case 6: r.Skip(8); return 0;
      case 7: return r.Bytes(r.I());
      case 8: return r.Str();
      case 9: { int t = r.B(), n = r.I(); var l = new List<object>(Math.Max(0, n)); for (int i = 0; i < n; i++) l.Add(Tag(r, t)); return l; }
      case 10: { var o = new Dictionary<string, object>(); for (;;) { int t = r.B(); if (t == 0) return o; string k = r.Str(); o[k] = Tag(r, t); } }
      case 11: { int n = r.I(); var a = new int[n]; for (int i = 0; i < n; i++) a[i] = r.I(); return a; }
      case 12: { int n = r.I(); var a = new long[n]; for (int i = 0; i < n; i++) a[i] = r.L(); return a; }
    }
    throw new Exception("tag " + type);
  }
  static Dictionary<string, object> Map(object o, string k) { var d = o as Dictionary<string, object>; object v; return d != null && d.TryGetValue(k, out v) ? v as Dictionary<string, object> : null; }
  static T Get<T>(object o, string k) where T : class { var d = o as Dictionary<string, object>; object v; return d != null && d.TryGetValue(k, out v) ? v as T : null; }
  static int Int(object o, string k) { var d = o as Dictionary<string, object>; object v; return d != null && d.TryGetValue(k, out v) && v is int ? (int)v : 0; }

  // ---------- region files ----------
  static byte[] ReadShared(string path) { using (var f = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) { var b = new byte[f.Length]; int n = 0; while (n < b.Length) { int k = f.Read(b, n, b.Length - n); if (k <= 0) break; n += k; } return b; } }
  static Dictionary<string, object> Chunk(byte[] f, int index) {
    int off = ((f[index * 4] << 16) | (f[index * 4 + 1] << 8) | f[index * 4 + 2]) * 4096;
    if (off == 0 || off + 5 > f.Length) return null;
    int len = (f[off] << 24) | (f[off + 1] << 16) | (f[off + 2] << 8) | f[off + 3];
    if (len <= 1 || off + 4 + len > f.Length || f[off + 4] != 2) return null;
    try {
      using (var s = new DeflateStream(new MemoryStream(f, off + 7, len - 3), CompressionMode.Decompress)) using (var m = new MemoryStream()) {
        s.CopyTo(m); var r = new In(m.ToArray()); r.B(); r.Str(); return Map(Tag(r, 10), "Level");
      }
    } catch (Exception) { return null; }
  }
  static IEnumerable<Dictionary<string, object>> Chunks(string dir) {
    if (!Directory.Exists(dir)) yield break;
    foreach (var file in Directory.GetFiles(dir, "*.mca")) {
      byte[] f = null; try { f = ReadShared(file); } catch (IOException) { }
      if (f == null || f.Length < 8192) continue;
      for (int i = 0; i < 1024; i++) { var c = Chunk(f, i); if (c != null) yield return c; }
    }
  }

  // Structures in one dimension: "name|x0 y0 z0 x1 y1 z1|detail". Detail names the interesting pieces and where they are.
  public static List<string> Structures(string dir) {
    var found = new List<string>(); int full = 0, minX = int.MaxValue, maxX = int.MinValue, minZ = int.MaxValue, maxZ = int.MinValue;
    foreach (var c in Chunks(dir)) {
      if (Get<string>(c, "Status") == "full") { full++; int cx = Int(c, "xPos"), cz = Int(c, "zPos"); minX = Math.Min(minX, cx); maxX = Math.Max(maxX, cx); minZ = Math.Min(minZ, cz); maxZ = Math.Max(maxZ, cz); }
      var starts = Map(Map(c, "Structures"), "Starts"); if (starts == null) continue;
      foreach (var kv in starts) {
        var bb = Get<int[]>(kv.Value, "BB"); var kids = Get<List<object>>(kv.Value, "Children"); if (bb == null || kids == null || kids.Count == 0) continue;
        string key = kv.Key.ToLower(); if (key.Contains("mineshaft")) continue;
        var notes = new List<string>();
        foreach (var k in kids) {
          string id = Get<string>(k, "id") ?? ""; var kb = Get<int[]>(k, "BB"); var pool = Map(k, "pool_element"); string loc = Get<string>(pool, "location") ?? Get<string>(k, "Template") ?? "";
          if (id.EndsWith("SHPR") || id.EndsWith("NeMT") || id.EndsWith("shpr") || id.EndsWith("nemt")) notes.Add(id + "@" + string.Join(" ", kb));
          else if (loc != "" && notes.Count < 2) notes.Add(loc);
        }
        found.Add(key + "|" + string.Join(" ", bb) + "|" + string.Join(", ", notes));
      }
    }
    found.Insert(0, "chunks|" + full + "|x " + minX * 16 + ".." + (maxX * 16 + 15) + " z " + minZ * 16 + ".." + (maxZ * 16 + 15));
    return found;
  }

  // Every bastion in a dimension: "x0 y0 z0 x1 y1 z1|piece@box;piece@box;...". Used to show a bastion without the terrain around it.
  public static List<string> Bastions(string dir) {
    var found = new List<string>();
    foreach (var c in Chunks(dir)) {
      var starts = Map(Map(c, "Structures"), "Starts"); if (starts == null) continue;
      foreach (var kv in starts.Where(k => k.Key.ToLower().Contains("bastion"))) {
        var bb = Get<int[]>(kv.Value, "BB"); var kids = Get<List<object>>(kv.Value, "Children"); if (bb == null || kids == null || kids.Count == 0) continue;
        var l = kids.Select(k => new { name = Get<string>(Map(k, "pool_element"), "location") ?? "", box = Get<int[]>(k, "BB") }).Where(k => k.name != "" && k.box != null);
        found.Add(string.Join(" ", bb) + "|" + string.Join(";", l.Select(k => k.name.Replace("minecraft:bastion/", "") + "@" + string.Join(" ", k.box))));
      }
    }
    return found;
  }

  // Reads one of the game's own structure files (gzipped NBT). Same output as Cut, but the first entry is the size.
  public static List<string> Piece(Stream gz, string outFile) {
    Dictionary<string, object> root; using (var s = new GZipStream(gz, CompressionMode.Decompress)) using (var m = new MemoryStream()) { s.CopyTo(m); var r = new In(m.ToArray()); r.B(); r.Str(); root = (Dictionary<string, object>)Tag(r, 10); }
    var size = Get<List<object>>(root, "size").Select(v => (int)v).ToArray(); var names = new List<string> { "minecraft:air" }; var map = new List<int>();
    foreach (var p in Get<List<object>>(root, "palette")) {
      string n = Get<string>(p, "Name"); var pr = Map(p, "Properties"); if (n == "minecraft:structure_void" || n == "minecraft:jigsaw" || n == "minecraft:cave_air") n = "minecraft:air";
      if (pr != null && pr.Count > 0 && n != "minecraft:air") n += "[" + string.Join(",", pr.OrderBy(q => q.Key, StringComparer.Ordinal).Select(q => q.Key + "=" + q.Value)) + "]";
      int id = names.IndexOf(n); if (id < 0) { id = names.Count; names.Add(n); } map.Add(id);
    }
    var grid = new ushort[size[0] * size[1] * size[2]];
    foreach (var b in Get<List<object>>(root, "blocks")) {
      var at = Get<List<object>>(b, "pos").Select(v => (int)v).ToArray(); int id = map[Int(b, "state")]; var nbt = Map(b, "nbt"); string final = Get<string>(nbt, "final_state");
      if (final != null) { id = names.IndexOf(final); if (id < 0) { id = names.Count; names.Add(final); } }
      grid[at[0] + size[0] * (at[2] + size[2] * at[1])] = (ushort)id;
    }
    if (outFile != null) { var bytes = new byte[grid.Length * 2]; Buffer.BlockCopy(grid, 0, bytes, 0, bytes.Length); File.WriteAllBytes(outFile, bytes); }
    names.Insert(0, string.Join(" ", size)); return names;
  }

  // Where a block is, one entry per 16-block section: "x y z count" of the first one found.
  public static List<string> Find(string dir, string block, int limit) {
    var found = new List<string>();
    foreach (var c in Chunks(dir)) {
      var sections = Get<List<object>>(c, "Sections"); if (sections == null) continue;
      foreach (var s in sections) {
        var pal = Get<List<object>>(s, "Palette"); var data = Get<long[]>(s, "BlockStates"); if (pal == null || data == null) continue;
        var hit = new bool[pal.Count]; bool any = false;
        for (int i = 0; i < pal.Count; i++) if (Get<string>(pal[i], "Name") == "minecraft:" + block) any = hit[i] = true;
        if (!any) continue;
        int bits = Math.Max(4, (int)Math.Ceiling(Math.Log(pal.Count, 2) - 1e-9)), per = 64 / bits, first = -1, count = 0; long mask = (1L << bits) - 1;
        for (int i = 0; i < 4096; i++) { int v = (int)((data[i / per] >> ((i % per) * bits)) & mask); if (v < hit.Length && hit[v]) { if (first < 0) first = i; count++; } }
        if (first < 0) continue;
        found.Add((Int(c, "xPos") * 16 + (first & 15)) + " " + (Int(s, "Y") * 16 + (first >> 8)) + " " + (Int(c, "zPos") * 16 + ((first >> 4) & 15)) + " x" + count);
        if (found.Count >= limit) return found;
      }
    }
    return found;
  }

  // Cuts a box of blocks out of a world. Writes <out>.bin (uint16 per block, x then z then y) and returns the list of block states.
  public static List<string> Cut(string dir, int x0, int y0, int z0, int w, int h, int d, string outFile) {
    var names = new List<string> { "minecraft:air" }; var ids = new Dictionary<string, int> { { "minecraft:air", 0 } };
    var grid = new ushort[w * h * d]; int missing = 0;
    for (int rx = x0 >> 9; rx <= (x0 + w - 1) >> 9; rx++) for (int rz = z0 >> 9; rz <= (z0 + d - 1) >> 9; rz++) {
      string file = Path.Combine(dir, "r." + rx + "." + rz + ".mca"); byte[] f = File.Exists(file) ? ReadShared(file) : null;
      for (int cx = Math.Max(rx * 32, x0 >> 4); cx <= Math.Min(rx * 32 + 31, (x0 + w - 1) >> 4); cx++) for (int cz = Math.Max(rz * 32, z0 >> 4); cz <= Math.Min(rz * 32 + 31, (z0 + d - 1) >> 4); cz++) {
        var c = f == null || f.Length < 8192 ? null : Chunk(f, (cx & 31) + (cz & 31) * 32); var sections = Get<List<object>>(c, "Sections");
        if (sections == null) { missing++; continue; }
        foreach (var s in sections) {
          int sy = Int(s, "Y") * 16; var pal = Get<List<object>>(s, "Palette"); var data = Get<long[]>(s, "BlockStates"); if (pal == null || data == null || sy + 15 < y0 || sy >= y0 + h) continue;
          var map = new int[pal.Count];
          for (int i = 0; i < pal.Count; i++) {
            string n = Get<string>(pal[i], "Name"); var pr = Map(pal[i], "Properties"); if (n == "minecraft:cave_air" || n == "minecraft:void_air") n = "minecraft:air";
            if (pr != null && pr.Count > 0) n += "[" + string.Join(",", pr.OrderBy(q => q.Key, StringComparer.Ordinal).Select(q => q.Key + "=" + q.Value)) + "]";
            int id; if (!ids.TryGetValue(n, out id)) { id = names.Count; ids[n] = id; names.Add(n); } map[i] = id;
          }
          int bits = Math.Max(4, (int)Math.Ceiling(Math.Log(pal.Count, 2) - 1e-9)), per = 64 / bits; long mask = (1L << bits) - 1;
          for (int i = 0; i < 4096; i++) {
            int bx = cx * 16 + (i & 15) - x0, bz = cz * 16 + ((i >> 4) & 15) - z0, by = sy + (i >> 8) - y0;
            if (bx < 0 || bz < 0 || by < 0 || bx >= w || bz >= d || by >= h) continue;
            int v = (int)((data[i / per] >> ((i % per) * bits)) & mask); if (v < map.Length) grid[bx + w * (bz + d * by)] = (ushort)map[v];
          }
        }
      }
    }
    var bytes = new byte[grid.Length * 2]; Buffer.BlockCopy(grid, 0, bytes, 0, bytes.Length); File.WriteAllBytes(outFile, bytes);
    names.Insert(0, "missing chunks: " + missing); return names;
  }
}
