export { DataExtractor } from './DataExtractor.js';
export { FileHandler } from './FileHandler.js';
export { FilenamePolicy } from './FilenamePolicy.js';
export { getEncodedGlyphValueFromColor, resolveGlyphByEncodedValue } from './CharacterResolver.js';
export {
	createLayerTargetProvider,
	getLayerTargetId,
	getLayerTargetOptions,
	resolveLayerExportTarget,
	resolveLayerStackExportTargets,
} from './LayerTarget.js';
export { LAYER_BLEND_MODE_NAMES, getLayerBlendModeName } from './LayerBlendModeNames.js';
export type {
	LayerExportOptions,
	LayerTargetOption,
	LayerTargetProvider,
	ResolvedLayerExportTarget,
	ResolvedLayerStackExportTarget,
} from './LayerTarget.js';
export type { ExportFrameContext, PrepareExportFrame } from './FramePreparation.js';
export {
	ExclusiveCaptureGate,
	FrameSequenceDriver,
	FrameSequenceError,
	createFrameSequenceAbortError,
	frameTiming,
	isFrameSequenceAbortError,
} from './frame-sequence/index.js';
export type {
	FrameSequenceDriverLike,
	FrameSequenceRenderOptions,
	FrameSequenceStagingSurface,
	PostDrawSubscription,
} from './frame-sequence/index.js';
