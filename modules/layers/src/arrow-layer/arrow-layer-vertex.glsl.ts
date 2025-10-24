// deck.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

export default `\
#version 300 es
#define SHADER_NAME arrow-layer-vertex-shader

in vec3 positions;
in vec4 instanceColors;
in vec3 instanceSourcePositions;
in vec3 instanceSourcePositions64Low;
// in vec4 instanceTargetColors;
// in vec3 instanceTargetPositions;
// in vec3 instanceTargetPositions64Low;
// in vec3 instancePickingColors;


out vec4 vColor;

void main(void) {
  // Simply place the unit geometry at the source position
  vec3 worldPos = instanceSourcePositions + positions * 5.0;

  // Project to clip space
  gl_Position = project_position_to_clipspace(worldPos, instanceSourcePositions64Low, vec3(0.0), geometry.position);

  vColor = instanceColors;
}
`;
