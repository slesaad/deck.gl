// deck.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {ShaderModule} from '@luma.gl/shadertools';

const uniformBlock = `\
uniform arcUniforms {
  float sizeScale;
} arc;
`;

export type ArrowProps = {
  sizeScale: number;
};

export const arrowUniforms = {
  name: 'arrow',
  vs: uniformBlock,
  fs: uniformBlock,
  uniformTypes: {
    sizeScale: 'f32'
  }
} as const satisfies ShaderModule<ArrowProps>;
