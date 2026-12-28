// Acts like the 1.16.1 recipe book, to test search crafts in any language. Used by tools/build-crafts.ps1. C# 5.
// A search looks through the name and tooltip of every item in a recipe group (so "ow" finds beds through Brown Bed), and the book
// shows the recipes from the groups it found that can be crafted right now. After a colon it also looks through item ids.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Web.Script.Serialization;

public class CraftBook {
  class Recipe { public string Id, Group, Result; public List<HashSet<string>> Needs = new List<HashSet<string>>(); public bool Small; }
  class Group { public string Key; public List<Recipe> Recipes = new List<Recipe>(); public List<string> Lines = new List<string>(), Paths = new List<string>(); }
  static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
  readonly List<Recipe> recipes = new List<Recipe>(); readonly Dictionary<string, object> tags;
  Dictionary<string, object> lang; List<Group> groups;
  static string Short(string s) { return s.Replace("minecraft:", ""); }
  static Dictionary<string, object> Obj(object o) { return o as Dictionary<string, object>; }

  public CraftBook(string dir) {
    tags = Obj(Json.DeserializeObject(File.ReadAllText(Path.Combine(dir, "_tags.json"))));
    foreach (var kv in Obj(Json.DeserializeObject(File.ReadAllText(Path.Combine(dir, "_recipes.json"))))) {
      var r = Obj(kv.Value); string type = Short((string)r["type"]); if (type != "crafting_shaped" && type != "crafting_shapeless") continue;
      var x = new Recipe { Id = kv.Key, Result = Short((string)Obj(r["result"])["item"]), Group = r.ContainsKey("group") && (string)r["group"] != "" ? (string)r["group"] : "~" + kv.Key };
      if (type == "crafting_shaped") {
        var rows = ((object[])r["pattern"]).Cast<string>().ToArray(); var key = Obj(r["key"]);
        foreach (char c in string.Concat(rows)) if (c != ' ') x.Needs.Add(Items(key[c.ToString()])); x.Small = rows.Length <= 2 && rows.Max(q => q.Length) <= 2;
      } else { foreach (var i in (object[])r["ingredients"]) x.Needs.Add(Items(i)); x.Small = x.Needs.Count <= 4; }
      recipes.Add(x);
    }
  }
  HashSet<string> Items(object o) {
    var s = new HashSet<string>(); if (o is object[]) { foreach (var i in (object[])o) s.UnionWith(Items(i)); return s; }
    var d = Obj(o); if (d.ContainsKey("item")) s.Add(Short((string)d["item"])); else foreach (var i in Tag(Short((string)d["tag"]))) s.Add(i); return s;
  }
  IEnumerable<string> Tag(string name) { return ((object[])Obj(tags[name])["values"]).Cast<string>().SelectMany(v => v[0] == '#' ? Tag(Short(v.Substring(1))) : new[] { Short(v) }); }

  // ---------- tooltips ----------
  // Damage added and attack speed, armour and toughness. The book reads the raw values, before the game adds the player's own 1 and 4.
  static readonly string[] MATS = { "wooden", "stone", "iron", "golden", "diamond", "netherite" };
  static double[] Tool(string item) {
    int m = Array.FindIndex(MATS, x => item.StartsWith(x + "_")); if (m < 0) return null; double b = new double[] { 0, 1, 2, 0, 3, 4 }[m];
    if (item.EndsWith("_sword")) return new[] { 3 + b, -2.4 }; if (item.EndsWith("_shovel")) return new[] { 1.5 + b, -3 }; if (item.EndsWith("_pickaxe")) return new[] { 1 + b, -2.8 };
    if (item.EndsWith("_axe")) return new[] { new double[] { 6, 8, 8, 6, 8, 9 }[m], new[] { -3.2, -3.2, -3.1, -3, -3, -3 }[m] }; if (item.EndsWith("_hoe")) return new[] { 0, new double[] { -3, -2, -1, -3, 0, 0 }[m] }; return null;
  }
  static readonly Dictionary<string, int[]> ARMOUR = new Dictionary<string, int[]> { { "leather", new[] { 1, 3, 2, 1 } }, { "iron", new[] { 2, 6, 5, 2 } }, { "golden", new[] { 2, 5, 3, 1 } }, { "diamond", new[] { 3, 8, 6, 3 } } };
  string T(string k) { object v; return lang.TryGetValue(k, out v) ? (string)v : english.TryGetValue(k, out v) ? (string)v : k; }
  Dictionary<string, object> english;
  public string Name(string item) { object v; foreach (var d in new[] { lang, english }) foreach (var p in new[] { "item.minecraft.", "block.minecraft." }) if (d.TryGetValue(p + item, out v)) return (string)v; return item; }
  static string Fill(string f, string a, string b) { var parts = new[] { a, b }; int i = 0; return System.Text.RegularExpressions.Regex.Replace(f, @"%(?:(\d)\$)?s|%%", m => m.Value == "%%" ? "%" : m.Groups[1].Success ? parts[int.Parse(m.Groups[1].Value) - 1] : parts[i++]); }
  string Modifier(double v, string attribute) { if (v == 0) return null; string n = Math.Abs(v).ToString("0.##", CultureInfo.InvariantCulture); return Fill(T(v > 0 ? "attribute.modifier.plus.0" : "attribute.modifier.take.0"), n, T("attribute.name." + attribute)); }
  IEnumerable<string> Lines(string item) {
    yield return Name(item); var t = Tool(item);
    if (t != null) { yield return T("item.modifiers.mainhand"); yield return Modifier(t[0], "generic.attack_damage"); yield return Modifier(t[1], "generic.attack_speed"); yield break; }
    var slots = new[] { "helmet", "chestplate", "leggings", "boots" }; int at = Array.FindIndex(slots, s => item.EndsWith("_" + s)); if (at < 0) yield break;
    int[] a; if (!ARMOUR.TryGetValue(item.Substring(0, item.LastIndexOf('_')), out a)) yield break;
    yield return T("item.modifiers." + new[] { "head", "chest", "legs", "feet" }[at]); yield return Modifier(a[at], "generic.armor"); if (item.StartsWith("diamond")) yield return Modifier(2, "generic.armor_toughness");
  }

  public void Load(string dir, string code) {
    english = Obj(Json.DeserializeObject(File.ReadAllText(Path.Combine(dir, "en_us.json"), Encoding.UTF8))); lang = Obj(Json.DeserializeObject(File.ReadAllText(Path.Combine(dir, code + ".json"), Encoding.UTF8)));
    groups = recipes.GroupBy(r => r.Group).Select(g => { var x = new Group { Key = g.Key, Recipes = g.ToList() }; foreach (var item in g.Select(r => r.Result).Distinct()) { x.Paths.Add(item); foreach (var l in Lines(item)) if (!string.IsNullOrEmpty(l)) x.Lines.Add(l.Trim().ToLowerInvariant()); } return x; }).ToList();
  }
  public string Title() { return (string)lang["language.name"] + " (" + (string)lang["language.region"] + ")"; }

  // ---------- searching ----------
  static bool CanMake(Recipe r, Dictionary<string, int> have) { var left = new Dictionary<string, int>(have); return Fit(r.Needs.OrderBy(n => n.Count).ToList(), 0, left); }
  static bool Fit(List<HashSet<string>> needs, int i, Dictionary<string, int> left) {
    if (i == needs.Count) return true;
    foreach (var item in left.Keys.ToList()) if (left[item] > 0 && needs[i].Contains(item)) { left[item]--; if (Fit(needs, i + 1, left)) return true; left[item]++; }
    return false;
  }
  static bool Finds(Group g, string q) {
    int c = q.IndexOf(':'); if (c < 0) return g.Lines.Any(l => l.Contains(q));
    if (!"minecraft".Contains(q.Substring(0, c).Trim())) return false; string p = q.Substring(c + 1).Trim(); return g.Paths.Any(x => x.Contains(p)) || g.Lines.Any(l => l.Contains(p));
  }
  // What can be crafted now, by group. have: "item count,item count".
  Dictionary<Group, List<string>> Craftable(string have, bool small) {
    var h = have.Split(',').Select(x => x.Trim().Split(' ')).ToDictionary(x => x[0], x => int.Parse(x[1])); var o = new Dictionary<Group, List<string>>();
    foreach (var g in groups) { var l = g.Recipes.Where(r => (!small || r.Small) && CanMake(r, h)).Select(r => r.Result).Distinct().ToList(); if (l.Count > 0) o[g] = l; } return o;
  }
  // The items a search shows, in English ids. Underscores in the search stand for spaces, as in the community lists.
  public string[] Shows(string have, bool small, string search) { string q = search[0] == ':' ? search : search.Replace('_', ' '); return Craftable(have, small).Where(k => Finds(k.Key, q)).SelectMany(k => k.Value).Distinct().ToArray(); }
  // The best searches of up to 3 characters for a set of items: fewest other results first, then shortest.
  public string[] Best(string have, bool small, string[] want, int count) {
    var can = Craftable(have, small); var mine = can.Where(k => k.Value.Any(want.Contains)).Select(k => k.Key).ToList(); if (mine.Count == 0) return new string[0];
    var tries = new HashSet<string>(); foreach (var l in mine[0].Lines) for (int n = 1; n <= 3; n++) for (int i = 0; i + n <= l.Length; i++) { string s = l.Substring(i, n); if (!s.Contains(':') && s.Trim().Length > 0) tries.Add(s); }
    return tries.Where(s => mine.All(g => Finds(g, s))).Select(s => new { s, junk = can.Where(k => Finds(k.Key, s)).SelectMany(k => k.Value).Distinct().Except(want).Count() }).OrderBy(x => x.junk).ThenBy(x => x.s.Length).ThenBy(x => x.s.Count(c => c > 'z' || c < ' ')).ThenBy(x => x.s, StringComparer.Ordinal).Take(count).Select(x => x.s.Replace(' ', '_') + "|" + x.junk).ToArray();
  }
}
