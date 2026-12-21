import type { ExportFormat } from '../types.js';
import type { TextmodeExportAPI } from '../../types.js';
import type { OverlayEvents } from '../models/OverlayEvents.js';
import type { GIFExportOptions, GIFExportProgress } from '../../exporters/gif/index.js';
import type { VideoExportOptions, VideoExportProgress } from '../../exporters/video/index.js';
import type { ImageExportOptions } from '../../exporters/image/index.js';
import type { SVGExportOptions } from '../../exporters/svg/index.js';
import type { TXTExportOptions } from '../../exporters/txt/index.js';
import type { JSONExportOptions } from '../../exporters/json/index.js';
import { EventBus } from '../core/EventBus.js';

export interface ExportHooks {
	onGIFProgress?: (progress: GIFExportProgress) => void;
	onVideoProgress?: (progress: VideoExportProgress) => void;
}

type Executor = (api: TextmodeExportAPI, options: unknown, hooks: ExportHooks) => Promise<void> | void;

const EXECUTORS: Record<ExportFormat, Executor> = {
	txt: (api, options) => Promise.resolve(api.saveStrings(options as TXTExportOptions)),
	json: (api, options) => Promise.resolve(api.saveJSON(options as JSONExportOptions)),
	image: (api, options) => api.saveCanvas(options as ImageExportOptions),
	svg: (api, options) => Promise.resolve(api.saveSVG(options as SVGExportOptions)),
	gif: (api, options, hooks) => {
		const payload: GIFExportOptions = {
			...(options as GIFExportOptions),
			onProgress: hooks.onGIFProgress,
		};
		return api.saveGIF(payload);
	},
	video: (api, options, hooks) => {
		const payload: VideoExportOptions = {
			...(options as VideoExportOptions),
			onProgress: hooks.onVideoProgress,
		};
		return api.saveVideo(payload);
	},
};

export class ExportService {
	private readonly api: TextmodeExportAPI;
	private readonly events: EventBus<OverlayEvents>;

	constructor(api: TextmodeExportAPI, events: EventBus<OverlayEvents>) {
		this.api = api;
		this.events = events;
	}

	public async _requestExport(format: ExportFormat, options: unknown, hooks: ExportHooks = {}): Promise<void> {
		this.events._emit('export:request', { format });
		try {
			const forwardingHooks: ExportHooks = {
				onGIFProgress: hooks.onGIFProgress
					? (progress) => {
							hooks.onGIFProgress?.(progress);
							this.events._emit('export:progress', { format, progress });
						}
					: format === 'gif'
						? (progress) => this.events._emit('export:progress', { format, progress })
						: undefined,
				onVideoProgress: hooks.onVideoProgress
					? (progress) => {
							hooks.onVideoProgress?.(progress);
							this.events._emit('export:progress', { format, progress });
						}
					: format === 'video'
						? (progress) => this.events._emit('export:progress', { format, progress })
						: undefined,
			};

			await EXECUTORS[format](this.api, options, forwardingHooks);
			this.events._emit('export:success', { format });
		} catch (error) {
			this.events._emit('export:error', { format, error: error as Error });
			throw error;
		}
	}
}
