export const vertexShader = /* glsl */`
attribute vec2 position;
attribute vec2 uv;
varying vec2 pos;
void main()
{
  pos = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

export const fragmentShader = /* glsl */`
precision highp float;
uniform sampler2D u_texture;    
uniform vec2 texture_size;
varying vec2 pos;
uniform float random;

uniform float threshold;
uniform float range;
uniform int iterations;
uniform float grain;

// GLSL ES 1.00 loops need a constant bound.
#define MAX_ITERATIONS 16

float mod289(float x)  { return x - floor(x / 289.0) * 289.0; }
float permute(float x) { return mod289((34.0*x + 1.0) * x); }
float rand(float x)    { return fract(x / 41.0); }

// Helper: Calculate a stochastic approximation of the avg color around a pixel
vec4 average(sampler2D tex, vec2 pos, float range, inout float h)
{
  // Compute a random rangle and distance
  float dist = rand(h) * range;     h = permute(h);
  float dir  = rand(h) * 6.2831853; h = permute(h);

  vec2 pt = dist / texture_size;
  vec2 o = vec2(cos(dir), sin(dir));

  // Sample at quarter-turn intervals around the source pixel
  vec4 ref[4];
  ref[0] = texture2D(tex, pos + pt * vec2( o.x,  o.y));
  ref[1] = texture2D(tex, pos + pt * vec2(-o.y,  o.x));
  ref[2] = texture2D(tex, pos + pt * vec2(-o.x, -o.y));
  ref[3] = texture2D(tex, pos + pt * vec2( o.y, -o.x));

  // Return the (normalized) average
  return (ref[0] + ref[1] + ref[2] + ref[3]) * 0.25;
}

void main ()
{
  float h;
  // Initialize the PRNG by hashing the position + a random uniform
  vec3 m = vec3(pos, random) + vec3(1.0);
  h = permute(permute(permute(m.x)+m.y)+m.z);

  // Sample the source pixel
  vec4 col = texture2D(u_texture, pos);

  for (int i = 1; i <= MAX_ITERATIONS; i++) {
    if (i > iterations) break;
    // Use the average instead if the difference is below the threshold
    vec4 avg = average(u_texture, pos, float(i) * range, h);
    vec4 diff = abs(col - avg);
    col = mix(avg, col, step(vec4(threshold / (float(i) * 16384.0)), diff));
  }

  // Add some random noise to the output
  vec3 noise;
  noise.x = rand(h); h = permute(h);
  noise.y = rand(h); h = permute(h);
  noise.z = rand(h); h = permute(h);
  col.rgb += (grain/8192.0) * (noise - vec3(0.5));

  gl_FragColor = col;
}
`
