// terrain-weather-glsl.ts
//
// The GLSL that `terrain-weather-shading.ts` splices into three's standard
// (MeshStandardMaterial) shader for the terrain: the world position and
// uprightness of each fragment, the cloud shadow read from the cloud field
// under it, and how wet it is — darker and glossier all over, with puddles
// on level ground (crisp, on the 16-texel pixel grid) that mirror the sky at
// a glance. Anchors are the standard shader's `#include` lines;
// `terrain-weather-shading.test.ts` checks every one is still there.

import { ShaderChunk } from "three";
import { PIXELS_PER_WORLD_UNIT } from "../textures/pixel-textures";

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

export const TERRAIN_WEATHER_VERTEX_PARS = /* glsl */ `
varying vec3 vWeatherWorld;
varying float vWeatherUp;
`;

export const TERRAIN_WEATHER_VERTEX = /* glsl */ `
#ifdef USE_INSTANCING
  vWeatherWorld = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
#else
  vWeatherWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
#endif
vWeatherUp = normalize( mat3( modelMatrix ) * objectNormal ).y;
`;

export const TERRAIN_WEATHER_FRAGMENT_PARS = /* glsl */ `
uniform sampler2D uWeatherCloudShadowMap;
uniform vec2 uWeatherCloudShadowOrigin;
uniform float uWeatherCloudShadowScale;
uniform float uWeatherCloudShadowCover;
uniform float uWeatherCloudShadowStrength;
uniform float uWeatherWetness;
uniform float uWeatherWetResponse;
uniform vec3 uWeatherWetSky;
varying vec3 vWeatherWorld;
varying float vWeatherUp;

float weatherHash( vec2 p ) {
  vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
  p3 += dot( p3, p3.yzx + 33.33 );
  return fract( ( p3.x + p3.y ) * p3.z );
}

float weatherNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = weatherHash( i );
  float b = weatherHash( i + vec2( 1.0, 0.0 ) );
  float c = weatherHash( i + vec2( 0.0, 1.0 ) );
  float d = weatherHash( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}

// 1 under the heart of a cloud, 0 in the open, soft at the edges
float weatherCloudShadow() {
  vec2 uv = ( vWeatherWorld.xz - uWeatherCloudShadowOrigin ) * uWeatherCloudShadowScale;
  float rank = texture2D( uWeatherCloudShadowMap, uv ).r;
  return 1.0 - smoothstep( uWeatherCloudShadowCover - 0.08, uWeatherCloudShadowCover, rank );
}
`;

/**
 * After the albedo is read: darken it as the ground soaks, more in puddles.
 * The puddles' noise is only worked out where there can be one — level
 * ground, more than half soaked — so dry weather (most of the time) costs a
 * multiply, not eight hashes a pixel: every pixel of the terrain runs this,
 * and on a software renderer (the PR screenshot bot's) it was the heaviest
 * part of the frame.
 */
export const TERRAIN_WEATHER_WET_ALBEDO = /* glsl */ `
float weatherWet = clamp( uWeatherWetness * uWeatherWetResponse, 0.0, 1.0 );
float weatherPuddle = 0.0;
if ( weatherWet > 0.5 && vWeatherUp > 0.9 ) {
  vec2 weatherTexel = floor( vWeatherWorld.xz * ${glslFloat(PIXELS_PER_WORLD_UNIT)} ) / ${glslFloat(PIXELS_PER_WORLD_UNIT)};
  weatherPuddle = smoothstep( 0.9, 0.98, vWeatherUp )
    * smoothstep( 0.72, 0.78, weatherNoise( weatherTexel * 0.7 ) * 0.75 + weatherNoise( weatherTexel * 2.1 ) * 0.25 )
    * smoothstep( 0.5, 1.0, weatherWet );
}
diffuseColor.rgb *= 1.0 - 0.22 * weatherWet - 0.24 * weatherPuddle;
`;

/** After the roughness is read: wet ground turns glossy, puddles glassy. */
export const TERRAIN_WEATHER_WET_ROUGHNESS = /* glsl */ `
roughnessFactor = mix( roughnessFactor, 0.45, weatherWet * 0.85 );
roughnessFactor = mix( roughnessFactor, 0.12, weatherPuddle );
`;

/**
 * Before the lights are summed: how much sunlight the clouds let through
 * (the cloud field is only read while there are cloud shadows to cast —
 * none at night, in caverns or under a solid deck).
 */
export const TERRAIN_WEATHER_SUNLIGHT = /* glsl */ `
float weatherSunlight = 1.0;
if ( uWeatherCloudShadowStrength > 0.0 ) {
  weatherSunlight -= uWeatherCloudShadowStrength * weatherCloudShadow();
}
`;

/** Before the colour is written: puddles mirror the sky, most at a glancing angle. */
export const TERRAIN_WEATHER_PUDDLE_SHEEN = /* glsl */ `
if ( weatherPuddle > 0.0 ) {
  vec3 weatherView = normalize( cameraPosition - vWeatherWorld );
  float weatherFresnel = pow( 1.0 - clamp( weatherView.y, 0.0, 1.0 ), 4.0 );
  outgoingLight = mix( outgoingLight, uWeatherWetSky * 0.8, weatherPuddle * ( 0.08 + 0.42 * weatherFresnel ) );
}
`;

/** Where the directional (sun) light's colour is read inside the light loop. */
export const DIRECTIONAL_LIGHT_INFO_ANCHOR = "getDirectionalLightInfo( directionalLight, directLight );";

/**
 * Three's light loop with the clouds' shadow applied to the directional
 * light only: the ambient light (the sky) and point lights (campfires,
 * spells) are left as they are.
 */
export function shadedLightsFragmentBegin(): string {
  return ShaderChunk.lights_fragment_begin.replace(
    DIRECTIONAL_LIGHT_INFO_ANCHOR,
    `${DIRECTIONAL_LIGHT_INFO_ANCHOR}\n\t\tdirectLight.color *= weatherSunlight;`,
  );
}
