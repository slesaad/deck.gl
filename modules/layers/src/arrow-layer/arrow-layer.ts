// deck.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  Layer,
  project32,
  picking,
  UpdateParameters,
  LayerProps,
  LayerDataSource,
  AccessorFunction,
  Position,
  Accessor,
  Color,
  DefaultProps
} from '@deck.gl/core';

import {Model, Geometry} from '@luma.gl/engine';

import {arrowUniforms, ArrowProps} from './arrow-layer-uniforms';
import vs from './arrow-layer-vertex.glsl';
import fs from './arrow-layer-fragment.glsl';

const DEFAULT_COLOR: [number, number, number, number] = [0, 0, 0, 255];

const defaultProps: DefaultProps<ArrowLayerProps> = {
  getSourcePosition: {type: 'accessor', value: (x: any) => x.sourcePosition},
  getTargetPosition: {type: 'accessor', value: (x: any) => x.targetPosition},
  getColor: {type: 'accessor', value: DEFAULT_COLOR},

  sizeScale: {type: 'number', value: 1}
};

/** All properties supported by ArrowLayer. */
export type ArrowLayerProps<DataT = unknown> = _ArrowLayerProps<DataT> & LayerProps;

/** Properties added by ArrowLayer. */
type _ArrowLayerProps<DataT> = {
  data: LayerDataSource<DataT>;

  /**
   * The scale multiplier for the arrow length.
   * @default 1
   */
  sizeScale?: number;

  /**
   * Method called to retrieve the source position of each object.
   * @default object => object.sourcePosition
   */
  getSourcePosition?: AccessorFunction<DataT, Position>;

  /**
   * Method called to retrieve the target position of each object.
   * @default object => object.targetPosition
   */
  getTargetPosition?: AccessorFunction<DataT, Position>;

  /**
   * The rgba color is in the format of `[r, g, b, [a]]`.
   * @default [0, 0, 0, 255]
   */
  getColor?: Accessor<DataT, Color>;
};

/** Render raised arcs joining pairs of source and target coordinates. */
export default class ArrowLayer<DataT = any, ExtraPropsT extends {} = {}> extends Layer<
  ExtraPropsT & Required<_ArrowLayerProps<DataT>>
> {
  static layerName = 'ArrowLayer';
  static defaultProps = defaultProps;

  state!: {
    models?: Model[];
  };

  getBounds(): [number[], number[]] | null {
    return this.getAttributeManager()?.getBounds([
      'instanceSourcePositions',
      'instanceTargetPositions'
    ]);
  }

  getShaders() {
    return super.getShaders({vs, fs, modules: [project32, picking, arrowUniforms]}); // 'project' module added by default.
  }

  initializeState() {
    const attributeManager = this.getAttributeManager()!;

    /* eslint-disable max-len */
    attributeManager.addInstanced({
      instanceSourcePositions: {
        size: 3,
        type: 'float64',
        fp64: this.use64bitPositions(),
        transition: true,
        accessor: 'getSourcePosition'
      },
      instanceTargetPositions: {
        size: 3,
        type: 'float64',
        fp64: this.use64bitPositions(),
        transition: true,
        accessor: 'getTargetPosition'
      },
      instanceColors: {
        size: this.props.colorFormat.length,
        type: 'unorm8',
        transition: true,
        accessor: 'getColor',
        defaultValue: DEFAULT_COLOR
      }
    });
    /* eslint-enable max-len */

    this.setState({models: this._getModels()});
  }

  protected _destroyModels() {
    for (const model of this.state.models || []) {
      model.destroy();
    }
    this.state.models = [];
  }

  updateState(params: UpdateParameters<this>): void {
    super.updateState(params);

    if (params.changeFlags.extensionsChanged) {
      this._destroyModels();
      this.state.models = this._getModels();
      this.getAttributeManager()!.invalidateAll();
    }
  }

  draw({uniforms}) {
    const {sizeScale} = this.props;
    const arrowProps: ArrowProps = {
      sizeScale
    };

    for (const model of this.state.models || []) {
      model.shaderInputs.setProps({arrow: arrowProps});
      model.draw(this.context.renderPass);
    }
  }

  protected _getModels(): [Model, Model] {
    // Shaft (line)
    const linePositions = new Float32Array([0, 0, 0, 1, 0, 0]);
    const lineGeometry = new Geometry({
      attributes: {positions: {size: 3, value: linePositions}},
      topology: 'line-strip'
    });
    const lineModel = new Model(this.context.device, {
      ...this.getShaders(),
      id: `${this.props.id}-line`,
      bufferLayout: this.getAttributeManager()!.getBufferLayouts(),
      geometry: lineGeometry,
      isInstanced: true
    });

    // Head (triangle)
    const headPositions = new Float32Array([1, 0, 0, 0.8, 0.1, 0, 0.8, -0.1, 0]);
    const headGeometry = new Geometry({
      attributes: {positions: {size: 3, value: headPositions}},
      topology: 'triangle-list'
    });
    const headModel = new Model(this.context.device, {
      ...this.getShaders(),
      id: `${this.props.id}-head`,
      bufferLayout: this.getAttributeManager()!.getBufferLayouts(),
      geometry: headGeometry,
      isInstanced: true
    });

    return [lineModel, headModel];
  }
}
