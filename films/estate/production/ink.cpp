// CPU cel pass over Blender evaluated meshes. Camera space depth is in metres.
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;
struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(float a) const { return {x * a, y * a, z * a}; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  V unit() const { return *this * (1 / sqrtf(1e-12f + dot(*this))); }
};
struct M {
  V a;
  float x;
  V b;
  float y;
  V c;
  float z;
  V rot(V p) { return {p.dot(a), p.dot(b), p.dot(c)}; }
  V apply(V p) { return rot(p) + V{x, y, z}; }
};
struct Vertex {
  V p, n;
};
struct Point {
  V screen, n, p;
};
static vector<float> depth;
static vector<V> color;
static int w, h;
static M camera;
static float lens, light;
extern "C" void start(int W, int H, M *cam, float focal, float l) {
  w = W;
  h = H;
  camera = *cam;
  lens = focal;
  light = l;
  depth.assign(w * h, 1000);
  color.assign(w * h, {19, 33, 55});
}
extern "C" void draw(M *m, Vertex *verts, int nv, int *tri, int nt, int rgb) {
  static vector<Point> points;
  points.resize(nv);
  V base{float(rgb >> 16 & 255), float(rgb >> 8 & 255), float(rgb & 255)};
  bool lit = rgb >> 24;
  for (int i = 0; i < nv; i++) {
    V p = m->apply(verts[i].p), q = camera.apply(p);
    float z = -q.z;
    points[i] = {{w * .5f + q.x * lens / z, h * .5f - q.y * lens / z, z},
                 m->rot(verts[i].n),
                 p};
  }
  for (int i = 0; i < nt; i++, tri += 3) {
    Point &A = points[tri[0]], &B = points[tri[1]], &C = points[tri[2]];
    auto a = A.screen, b = B.screen, c = C.screen;
    if (min({a.z, b.z, c.z}) < .015f)
      continue;
    int x0 = max(0, (int)ceilf(min({a.x, b.x, c.x}))),
        x1 = min(w - 1, (int)max({a.x, b.x, c.x}));
    int y0 = max(0, (int)ceilf(min({a.y, b.y, c.y}))),
        y1 = min(h - 1, (int)max({a.y, b.y, c.y}));
    if (x1 < x0 || y1 < y0)
      continue;
    b = b - a;
    c = c - a;
    float d = b.x * c.y - b.y * c.x;
    if (fabsf(d) < 1e-6f)
      continue;
    for (int y = y0; y <= y1; y++)
      for (int x = x0; x <= x1; x++) {
        float u = ((x - a.x) * c.y - (y - a.y) * c.x) / d,
              v = ((y - a.y) * b.x - (x - a.x) * b.y) / d;
        if (u < -.00001 || v < -.00001 || u + v > 1.00001)
          continue;
        int j = x + w * y;
        float s = (1 - u - v) / a.z, t = u / B.screen.z, r = v / C.screen.z,
              z = 1 / (s + t + r);
        if (z >= depth[j])
          continue;
        depth[j] = z;
        if (lit) {
          color[j] = base;
          continue;
        }
        V n = (A.n * s + B.n * t + C.n * r).unit(),
          p = (A.p * s + B.p * t + C.p * r) * z;
        V lamp = V{7, -6, 2.8} - p;
        float warm = clamp((-p.y - 3.85f) * 3.f, 0.f, 1.f) *
                     clamp((p.y + 10) * 2, 0.f, 1.f);
        float power = warm * (.55 + 4 / (4 + lamp.dot(lamp))) * light;
        float f = n.dot((V{-.55f, -.55f, .72f} + lamp.unit() * .45f).unit());
        float tone = f > .55 ? 1.07 : f > -.12 ? .91f : .62f;
        float rim = n.dot(V{.7f, .6f, .34f});
        float edge = rim > .72 ? 0.24f : 0;
        float blue = .56f + .14f * min(1.f, p.z);
        V col = {base.x * (.26f + .73f * power), base.y * (.43f + .46f * power),
                 base.z * (blue + .08f * power)};
        color[j] = col * tone + V{5, 6, 14} + V{90, 148, 203} * edge +
                   V{1.3f, 2, 2.8f} * min(z, 14.f);
      }
  }
}
extern "C" void finish(unsigned char *out, int frame) {
  unsigned seed = frame * 139;
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      int i = x + y * w;
      float z = depth[i], occ = 0;
      V c = color[i];
      if (x > 4 && x < w - 5 && y > 4 && y < h - 5) {
        for (int k : {1, -1, w, -w}) {
          if (depth[i + k] - z > z * .015f) {
            c = c * .34f;
            break;
          }
          if (z - depth[i + 4 * k] > .025f)
            occ += .06f;
        }
      }
      float dx = x / float(w) - .5f, dy = y / float(h) - .45f;
      seed = seed * 1664525 + 1013904223;
      c = c * (1.12f - .78f * (dx * dx + dy * dy) - occ) +
          V{1, 1, 1} * (float(seed >> 24) / 32 - 4);
      for (float f : {c.x, c.y, c.z})
        *out++ = clamp(f, 0.f, 255.f);
    }
}
