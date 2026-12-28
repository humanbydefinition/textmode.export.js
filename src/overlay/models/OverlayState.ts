import type { ExportFormat } from '../types';
import type { GIFExportProgress, GIFRecordingState } from '../../exporters/gif/index';
import type { VideoExportProgress, VideoRecordingState } from '../../exporters/video/index';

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
