import type { ExportFormat } from '../types.js';
import type { GIFExportProgress, GIFRecordingState } from '../../exporters/gif/index.js';
import type { VideoExportProgress, VideoRecordingState } from '../../exporters/video/index.js';

export interface RecordingStateSnapshot {
	gif: GIFRecordingState;
	video: VideoRecordingState;
}

export interface OverlayState {
	format: ExportFormat;
	isBusy: boolean;
	gifProgress?: GIFExportProgress;
	videoProgress?: VideoExportProgress;
	error?: Error;
}

export const createInitialOverlayState = (initialFormat: ExportFormat): OverlayState => ({
	format: initialFormat,
	isBusy: false,
});
