// Hand-written CORRECT solutions used to test the Java and C harnesses (they must score 100%).
export const SOL = {
  java: {
    1: `class Solution { public int[] twoSum(int[] nums, int target) { HashMap<Integer,Integer> m = new HashMap<>(); for (int i = 0; i < nums.length; i++) { Integer j = m.get(target - nums[i]); if (j != null) return new int[]{j, i}; m.put(nums[i], i); } return new int[0]; } }`,
    15: `class Solution { public int[][] threeSum(int[] nums) { Arrays.sort(nums); List<int[]> r = new ArrayList<>(); for (int i = 0; i < nums.length - 2; i++) { if (i > 0 && nums[i] == nums[i-1]) continue; int l = i + 1, h = nums.length - 1; while (l < h) { int s = nums[i] + nums[l] + nums[h]; if (s < 0) l++; else if (s > 0) h--; else { r.add(new int[]{nums[i], nums[l], nums[h]}); l++; h--; while (l < h && nums[l] == nums[l-1]) l++; while (l < h && nums[h] == nums[h+1]) h--; } } } return r.toArray(new int[0][]); } }`,
    49: `class Solution { public String[][] groupAnagrams(String[] strs) { Map<String,List<String>> m = new HashMap<>(); for (String s : strs) { char[] c = s.toCharArray(); Arrays.sort(c); m.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(s); } String[][] r = new String[m.size()][]; int i = 0; for (List<String> l : m.values()) r[i++] = l.toArray(new String[0]); return r; } }`,
    76: `class Solution { public String minWindow(String s, String t) { if (t.length() == 0 || s.length() < t.length()) return ""; int[] need = new int[128]; for (char c : t.toCharArray()) need[c]++; int missing = t.length(), best = -1, bl = 0, l = 0; for (int r = 0; r < s.length(); r++) { if (need[s.charAt(r)]-- > 0) missing--; while (missing == 0) { if (best < 0 || r - l + 1 < best) { best = r - l + 1; bl = l; } if (++need[s.charAt(l)] > 0) missing++; l++; } } return best < 0 ? "" : s.substring(bl, bl + best); } }`,
    200: `class Solution { int R, C; char[][] g; public int numIslands(char[][] grid) { g = grid; R = g.length; C = R == 0 ? 0 : g[0].length; int n = 0; for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (g[i][j] == '1') { n++; dfs(i, j); } return n; } void dfs(int i, int j) { if (i < 0 || j < 0 || i >= R || j >= C || g[i][j] != '1') return; g[i][j] = '0'; dfs(i+1, j); dfs(i-1, j); dfs(i, j+1); dfs(i, j-1); } }`,
    104: `class Solution { public int maxDepth(TreeNode r) { return r == null ? 0 : 1 + Math.max(maxDepth(r.left), maxDepth(r.right)); } }`,
    206: `class Solution { public ListNode reverseList(ListNode h) { ListNode p = null; while (h != null) { ListNode n = h.next; h.next = p; p = h; h = n; } return p; } }`,
    141: `class Solution { public boolean hasCycle(ListNode head) { ListNode s = head, f = head; while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; } return false; } }`,
    23: `class Solution { public ListNode mergeKLists(ListNode[] lists) { PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val)); for (ListNode l : lists) if (l != null) pq.add(l); ListNode d = new ListNode(), t = d; while (!pq.isEmpty()) { ListNode n = pq.poll(); t.next = n; t = n; if (n.next != null) pq.add(n.next); } return d.next; } }`,
    133: `class Solution { public Node cloneGraph(Node node) { if (node == null) return null; Map<Node,Node> m = new HashMap<>(); Deque<Node> q = new ArrayDeque<>(); m.put(node, new Node(node.val)); q.add(node); while (!q.isEmpty()) { Node c = q.poll(); for (Node n : c.neighbors) { if (!m.containsKey(n)) { m.put(n, new Node(n.val)); q.add(n); } m.get(c).neighbors.add(m.get(n)); } } return m.get(node); } }`,
    146: `class LRUCache { LinkedHashMap<Integer,Integer> m = new LinkedHashMap<>(16, 0.75f, true); int cap; public LRUCache(int capacity) { cap = capacity; } public int get(int key) { Integer v = m.get(key); return v == null ? -1 : v; } public void put(int key, int value) { m.put(key, value); if (m.size() > cap) { Iterator<Integer> it = m.keySet().iterator(); it.next(); it.remove(); } } }`,
    295: `class MedianFinder { PriorityQueue<Integer> lo = new PriorityQueue<>(Collections.reverseOrder()), hi = new PriorityQueue<>(); public MedianFinder() {} public void addNum(int num) { lo.add(num); hi.add(lo.poll()); if (hi.size() > lo.size()) lo.add(hi.poll()); } public double findMedian() { return lo.size() > hi.size() ? lo.peek() : ((double) lo.peek() + hi.peek()) / 2.0; } }`,
    297: `class Codec { public String serialize(TreeNode root) { StringBuilder sb = new StringBuilder(); ser(root, sb); return sb.toString(); } void ser(TreeNode n, StringBuilder sb) { if (n == null) { sb.append("#,"); return; } sb.append(n.val).append(','); ser(n.left, sb); ser(n.right, sb); } int p; String[] t; public TreeNode deserialize(String data) { t = data.split(","); p = 0; return de(); } TreeNode de() { String s = t[p++]; if (s.equals("#")) return null; TreeNode n = new TreeNode(Integer.parseInt(s)); n.left = de(); n.right = de(); return n; } }`,
  },
  c: {
    1: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) { for (int i = 0; i < numsSize; i++) for (int j = i + 1; j < numsSize; j++) if (nums[i] + nums[j] == target) { int* r = (int*)malloc(2 * sizeof(int)); r[0] = i; r[1] = j; *returnSize = 2; return r; } *returnSize = 0; return NULL; }`,
    15: `static int cmp(const void* a, const void* b) { return *(int*)a - *(int*)b; }
int** threeSum(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    qsort(nums, numsSize, sizeof(int), cmp); int cap = 16, n = 0; int** r = (int**)malloc(cap * sizeof(int*));
    for (int i = 0; i < numsSize - 2; i++) {
        if (i > 0 && nums[i] == nums[i-1]) continue;
        int l = i + 1, h = numsSize - 1;
        while (l < h) {
            int s = nums[i] + nums[l] + nums[h];
            if (s < 0) l++; else if (s > 0) h--;
            else { if (n == cap) { cap *= 2; r = (int**)realloc(r, cap * sizeof(int*)); } int* t = (int*)malloc(3 * sizeof(int)); t[0] = nums[i]; t[1] = nums[l]; t[2] = nums[h]; r[n++] = t; l++; h--; while (l < h && nums[l] == nums[l-1]) l++; while (l < h && nums[h] == nums[h+1]) h--; }
        }
    }
    *returnSize = n; *returnColumnSizes = (int*)malloc((n > 0 ? n : 1) * sizeof(int)); for (int i = 0; i < n; i++) (*returnColumnSizes)[i] = 3; return r;
}`,
    200: `static void dfs(char** g, int R, int* C, int i, int j) { if (i < 0 || i >= R || j < 0 || j >= C[i] || g[i][j] != '1') return; g[i][j] = '0'; dfs(g, R, C, i+1, j); dfs(g, R, C, i-1, j); dfs(g, R, C, i, j+1); dfs(g, R, C, i, j-1); }
int numIslands(char** grid, int gridSize, int* gridColSize) { int n = 0; for (int i = 0; i < gridSize; i++) for (int j = 0; j < gridColSize[i]; j++) if (grid[i][j] == '1') { n++; dfs(grid, gridSize, gridColSize, i, j); } return n; }`,
    104: `int maxDepth(struct TreeNode* root) { if (!root) return 0; int a = maxDepth(root->left), b = maxDepth(root->right); return 1 + (a > b ? a : b); }`,
    206: `struct ListNode* reverseList(struct ListNode* head) { struct ListNode* p = NULL; while (head) { struct ListNode* n = head->next; head->next = p; p = head; head = n; } return p; }`,
    141: `bool hasCycle(struct ListNode* head) { struct ListNode *s = head, *f = head; while (f && f->next) { s = s->next; f = f->next->next; if (s == f) return true; } return false; }`,
    133: `static struct Node* mp[105];
static struct Node* cl(struct Node* n) { if (mp[n->val]) return mp[n->val]; struct Node* c = (struct Node*)calloc(1, sizeof(struct Node)); c->val = n->val; mp[n->val] = c; c->numNeighbors = n->numNeighbors; c->neighbors = (struct Node**)malloc(sizeof(struct Node*) * (n->numNeighbors > 0 ? n->numNeighbors : 1)); for (int i = 0; i < n->numNeighbors; i++) c->neighbors[i] = cl(n->neighbors[i]); return c; }
struct Node* cloneGraph(struct Node* s) { if (!s) return NULL; memset(mp, 0, sizeof(mp)); return cl(s); }`,
    146: `typedef struct { int cap, n, tick; int *k, *v, *t; } LRUCache;
LRUCache* lRUCacheCreate(int capacity) { LRUCache* o = (LRUCache*)malloc(sizeof(LRUCache)); o->cap = capacity; o->n = 0; o->tick = 0; o->k = (int*)malloc(capacity * sizeof(int)); o->v = (int*)malloc(capacity * sizeof(int)); o->t = (int*)malloc(capacity * sizeof(int)); return o; }
int lRUCacheGet(LRUCache* o, int key) { for (int i = 0; i < o->n; i++) if (o->k[i] == key) { o->t[i] = ++o->tick; return o->v[i]; } return -1; }
void lRUCachePut(LRUCache* o, int key, int value) { int i; for (i = 0; i < o->n; i++) if (o->k[i] == key) { o->v[i] = value; o->t[i] = ++o->tick; return; } if (o->n < o->cap) i = o->n++; else { int m = 0; for (int j = 1; j < o->n; j++) if (o->t[j] < o->t[m]) m = j; i = m; } o->k[i] = key; o->v[i] = value; o->t[i] = ++o->tick; }
void lRUCacheFree(LRUCache* o) { free(o->k); free(o->v); free(o->t); free(o); }`,
    297: `static char* buf; static int len, cap;
static void put(const char* s) { int n = (int)strlen(s); if (len + n + 1 > cap) { cap = (len + n + 1) * 2; buf = (char*)realloc(buf, cap); } memcpy(buf + len, s, n + 1); len += n; }
static void ser(struct TreeNode* r) { if (!r) { put("#,"); return; } char t[16]; sprintf(t, "%d,", r->val); put(t); ser(r->left); ser(r->right); }
char* serialize(struct TreeNode* root) { buf = NULL; len = 0; cap = 0; put(""); ser(root); return buf; }
static char* p;
static struct TreeNode* de(void) { if (*p == '#') { p += 2; return NULL; } int v = (int)strtol(p, &p, 10); p++; struct TreeNode* n = (struct TreeNode*)calloc(1, sizeof(struct TreeNode)); n->val = v; n->left = de(); n->right = de(); return n; }
struct TreeNode* deserialize(char* data) { p = data; return de(); }`,
  },
};
