import type {
	VideoExportFormat,
	VideoExportOptions,
	VideoExportProgress,
	VideoGenerationOptions,
	VideoHardwareAcceleration,
	VideoQualityLevel,
	VideoRecordingState,
} from '../../exporters/video/index.js';
import { createVideoEncodingPlan } from '../../exporters/video/VideoEncodingPolicy.js';
import { overlayClasses } from '../utils/classes.js';
import { NumberInput } from '../components/inputs/NumberInput.js';
import { SelectInput } from '../components/inputs/SelectInput.js';
import { CheckboxInput } from '../components/inputs/CheckboxInput.js';
import { Field } from '../components/base/Field.js';
import { Container } from '../components/base/Container.js';
import { StatusDisplay } from '../components/display/StatusDisplay.js';
import type { BladeConfig } from './Blade.js';
import { Blade } from './Blade.js';

const FRAME_RATE_MIN = 1;
const FRAME_RATE_MAX = 60;
const FRAME_COUNT_MIN = 1;
const FRAME_COUNT_MAX = 60 * 60;

export class VideoBlade extends Blade<VideoExportOptions> {
	private formatSelect = this._manageComponent(
		new SelectInput<VideoExportFormat>({
			id: 'textmode-export-video-format',
			options: [
				{ value: 'mp4', label: 'MP4/H.264 (.mp4)' },
				{ value: 'webm', label: 'WebM (.webm)' },
			],
			defaultValue: 'mp4',
		})
	);

	private qualitySelect = this._manageComponent(
		new SelectInput<VideoQualityLevel>({
			id: 'textmode-export-video-quality',
			options: [
				{ value: 'very-low', label: 'very low' },
				{ value: 'low', label: 'low' },
				{ value: 'medium', label: 'medium' },
				{ value: 'high', label: 'high' },
				{ value: 'very-high', label: 'very high' },
			],
			defaultValue: 'medium',
		})
	);

	private frameRateInput = this._manageComponent(
		new NumberInput({
			defaultValue: '60',
			attributes: { min: String(FRAME_RATE_MIN), max: String(FRAME_RATE_MAX), step: '1' },
			formatDisplay: (numericValue) => (Number.isFinite(numericValue) ? `${numericValue} fps` : null),
		})
	);

	private frameCountInput = this._manageComponent(
		new NumberInput({
			defaultValue: '480',
			attributes: { min: String(FRAME_COUNT_MIN), max: String(FRAME_COUNT_MAX), step: '1' },
		})
	);

	private hardwareAccelerationSelect = this._manageComponent(
		new SelectInput<VideoHardwareAcceleration>({
			id: 'textmode-export-video-hardware-acceleration',
			options: [
				{ value: 'no-preference', label: 'no preference' },
				{ value: 'prefer-hardware', label: 'prefer hardware' },
				{ value: 'prefer-software', label: 'prefer software' },
			],
			defaultValue: 'no-preference',
		})
	);

	private keyFrameIntervalInput = this._manageComponent(
		new NumberInput({
			defaultValue: '2',
			attributes: { min: '0', step: '0.25' },
			formatDisplay: (numericValue) => (Number.isFinite(numericValue) ? `${numericValue}s` : null),
		})
	);

	private transparencyInput = this._manageComponent(
		new CheckboxInput({
			id: 'textmode-export-video-transparent',
			label: 'preserve transparency',
			defaultChecked: false,
		})
	);

	private status = this._manageComponent(
		new StatusDisplay({
			title: 'status',
			message: 'ready to record',
			variant: 'neutral',
			context: 'video',
		})
	);

	private estimate = this._manageComponent(
		new StatusDisplay({
			title: 'estimate',
			message: 'logical dimensions · duration · size',
			variant: 'neutral',
			context: 'video',
		})
	);

	private recordingState: VideoRecordingState = 'idle';

	private resizeObserver?: ResizeObserver;

	constructor(config: BladeConfig<VideoExportOptions>) {
		super(config, { recording: true });
	}

	render(): HTMLElement {
		const container = document.createElement('div');
		container.classList.add(overlayClasses.stack);

		const formatRow = new Container('row');
		formatRow.mount(container);

		const formatField = new Field({
			label: 'video format',
			labelFor: 'textmode-export-video-format',
			variant: 'compact',
		});
		formatField.mount(formatRow.root);
		this.formatSelect.mount(formatField.root);

		const qualityField = new Field({
			label: 'quality',
			labelFor: 'textmode-export-video-quality',
			variant: 'compact',
		});
		qualityField.mount(formatRow.root);
		this.qualitySelect.mount(qualityField.root);

		const timingRow = new Container('row');
		timingRow.mount(container);

		const frameCountField = new Field({
			label: 'number of frames',
			labelFor: 'textmode-export-video-frame-count',
			variant: 'compact',
		});
		frameCountField.mount(timingRow.root);
		this.frameCountInput.mount(frameCountField.root);
		this.frameCountInput.inputElement.id = 'textmode-export-video-frame-count';

		const frameRateField = new Field({
			label: 'frame rate (fps)',
			labelFor: 'textmode-export-video-frame-rate',
			variant: 'compact',
		});
		frameRateField.mount(timingRow.root);
		this.frameRateInput.mount(frameRateField.root);
		this.frameRateInput.inputElement.id = 'textmode-export-video-frame-rate';

		const hardwareRow = new Container('row');
		hardwareRow.mount(container);

		const hardwareAccelerationField = new Field({
			label: 'hardware',
			labelFor: 'textmode-export-video-hardware-acceleration',
			variant: 'compact',
		});
		hardwareAccelerationField.mount(hardwareRow.root);
		this.hardwareAccelerationSelect.mount(hardwareAccelerationField.root);

		const keyFrameIntervalField = new Field({
			label: 'keyframe interval',
			labelFor: 'textmode-export-video-keyframe-interval',
			variant: 'compact',
		});
		keyFrameIntervalField.mount(hardwareRow.root);
		this.keyFrameIntervalInput.mount(keyFrameIntervalField.root);
		this.keyFrameIntervalInput.inputElement.id = 'textmode-export-video-keyframe-interval';

		this.transparencyInput.mount(container);
		this.formatSelect.selectElement.addEventListener('change', this.handleFormatChange);
		this.syncTransparencyAvailability();
		this.qualitySelect.selectElement.addEventListener('change', this.handleQualityChange);
		this.frameCountInput.inputElement.addEventListener('input', this.handleEstimateChange);
		this.frameRateInput.inputElement.addEventListener('input', this.handleEstimateChange);
		this.formatSelect.selectElement.addEventListener('change', this.handleEstimateChange);

		this.estimate.mount(container);
		this.status.mount(container);
		this.syncOutputEstimate();
		if (this._config.videoDimensionsTarget && typeof ResizeObserver !== 'undefined') {
			this.resizeObserver = new ResizeObserver(() => this.syncOutputEstimate());
			this.resizeObserver.observe(this._config.videoDimensionsTarget);
		}

		return container;
	}

	getOptions(): VideoExportOptions {
		const defaults = this._config.defaultOptions;
		const frameCount = Number.parseInt(this.frameCountInput.value, 10);
		const frameRate = Number.parseFloat(this.frameRateInput.value);
		const keyFrameInterval = Number.parseFloat(this.keyFrameIntervalInput.value);
		const format = this.formatSelect.value;

		const options: VideoExportOptions = {
			format,
			quality: this.qualitySelect.value,
			hardwareAcceleration: this.hardwareAccelerationSelect.value,
			keyFrameInterval: Number.isFinite(keyFrameInterval) ? keyFrameInterval : (defaults.keyFrameInterval ?? 2),
			frameCount: Number.isFinite(frameCount) ? frameCount : (defaults.frameCount ?? 480),
			frameRate: Number.isFinite(frameRate) ? frameRate : (defaults.frameRate ?? 60),
		};

		if (format === 'webm') {
			options.transparent = this.transparencyInput.checked;
		}

		return options;
	}

	setDefaults(values: Partial<VideoExportOptions>): void {
		Object.assign(this._config.defaultOptions, values);
		this.reset();
	}

	reset(): void {
		this.recordingState = 'idle';
		this.applyDefaults();
		this.syncReadyStatus();
	}

	validate(): boolean {
		const frameCount = Number.parseInt(this.frameCountInput.value, 10);
		const frameRate = Number.parseFloat(this.frameRateInput.value);
		const keyFrameInterval = Number.parseFloat(this.keyFrameIntervalInput.value);
		return (
			Number.isFinite(frameCount) &&
			frameCount >= FRAME_COUNT_MIN &&
			Number.isFinite(frameRate) &&
			frameRate >= FRAME_RATE_MIN &&
			Number.isFinite(keyFrameInterval) &&
			keyFrameInterval >= 0
		);
	}

	isRecording(): boolean {
		return this.recordingState === 'recording' || this.recordingState === 'encoding';
	}

	setRecordingState(state: VideoRecordingState, progress?: VideoExportProgress): void {
		this.recordingState = state;
		const disabled = state === 'recording' || state === 'encoding';
		this.formatSelect.selectElement.disabled = disabled;
		this.qualitySelect.selectElement.disabled = disabled;
		this.frameCountInput.inputElement.disabled = disabled;
		this.frameRateInput.inputElement.disabled = disabled;
		this.hardwareAccelerationSelect.selectElement.disabled = disabled;
		this.keyFrameIntervalInput.inputElement.disabled = disabled;
		this.transparencyInput.inputElement.disabled = disabled || this.formatSelect.value !== 'webm';

		this.syncStatus(state, progress);
	}

	handleProgress(progress: VideoExportProgress): void {
		this.syncStatus(progress.state, progress);
	}

	private syncStatus(
		state: VideoRecordingState | VideoExportProgress['state'],
		progress?: VideoExportProgress
	): void {
		switch (state) {
			case 'recording': {
				const frameIndex = progress?.frameIndex ?? 0;
				const total = progress?.totalFrames ?? this.resolvePlannedFrameCount();
				if (total) {
					const bounded = Math.min(Math.max(0, Math.round(frameIndex)), total);
					this.status.setMessage(`recording ${bounded}/${total} frames`, 'active');
				} else {
					this.status.setMessage(`recording ${Math.max(0, Math.round(frameIndex))} frames`, 'active');
				}
				break;
			}
			case 'encoding': {
				this.status.setMessage(
					progress?.phase === 'writing' ? 'writing video to disk' : 'finalizing video',
					'active'
				);
				break;
			}
			case 'completed': {
				this.status.setMessage('saved to disk', 'active');
				break;
			}
			case 'error': {
				this.status.setMessage(progress?.message ? `error: ${progress.message}` : 'recording failed', 'alert');
				break;
			}
			default: {
				this.syncReadyStatus();
				break;
			}
		}
	}

	private resolvePlannedFrameCount(): number | undefined {
		const frameCount = Number.parseInt(this.frameCountInput.value, 10);
		return Number.isFinite(frameCount) && frameCount > 0 ? Math.round(frameCount) : undefined;
	}

	private applyDefaults(): void {
		const defaults = this._config.defaultOptions;

		this.formatSelect.value = defaults.format ?? 'mp4';
		this.qualitySelect.value = this.resolveQuality(defaults.quality);
		this.frameCountInput.value = String(defaults.frameCount ?? 480);
		this.frameRateInput.value = String(defaults.frameRate ?? 60);
		this.hardwareAccelerationSelect.value = defaults.hardwareAcceleration ?? 'no-preference';
		this.keyFrameIntervalInput.value = String(defaults.keyFrameInterval ?? 2);
		this.transparencyInput.checked = Boolean(defaults.transparent);

		this.frameCountInput.refresh();
		this.frameRateInput.refresh();
		this.keyFrameIntervalInput.refresh();
		this.syncTransparencyAvailability();
	}

	private resolveQuality(value: VideoExportOptions['quality']): VideoQualityLevel {
		return value === 'very-low' ||
			value === 'low' ||
			value === 'medium' ||
			value === 'high' ||
			value === 'very-high'
			? value
			: 'medium';
	}

	private readonly handleQualityChange = () => {
		if (!this.isRecording()) this.syncReadyStatus();
		this.syncOutputEstimate();
	};

	private readonly handleEstimateChange = () => this.syncOutputEstimate();

	private syncReadyStatus(): void {
		this.status.setMessage('constant quality; file size depends on content', 'neutral');
	}

	private readonly handleFormatChange = () => {
		this.syncTransparencyAvailability();
		this.syncOutputEstimate();
	};

	private syncOutputEstimate(): void {
		if (!this.estimate.isMounted()) return;
		const dimensions = this._config.videoDimensionsProvider?.();
		const frameCount = Number.parseInt(this.frameCountInput.value, 10);
		const frameRate = Number.parseFloat(this.frameRateInput.value);
		if (!dimensions || !Number.isFinite(frameCount) || !Number.isFinite(frameRate) || frameRate <= 0) {
			this.estimate.setMessage('logical dimensions · duration · size', 'neutral');
			return;
		}
		const options: VideoGenerationOptions = {
			format: this.formatSelect.value,
			frameCount: Math.max(1, Math.round(frameCount)),
			frameRate,
			quality: this.qualitySelect.value,
			hardwareAcceleration: this.hardwareAccelerationSelect.value,
			keyFrameInterval: Number.parseFloat(this.keyFrameIntervalInput.value) || 2,
			pixelDensity: 1,
			width: dimensions.width,
			height: dimensions.height,
			transparent: this.formatSelect.value === 'webm' && this.transparencyInput.checked,
			debugLogging: false,
		};
		try {
			const plan = createVideoEncodingPlan(options);
			this.estimate.setMessage(
				`${plan.width}×${plan.height} · ${(plan.frameCount / plan.frameRate).toFixed(1)}s · content-dependent size`,
				'neutral'
			);
		} catch {
			this.estimate.setMessage(
				`${dimensions.width}×${dimensions.height} · MP4 requires even dimensions`,
				'alert'
			);
		}
	}

	protected override _onUnmount(): void {
		this.resizeObserver?.disconnect();
		this.resizeObserver = undefined;
		this.qualitySelect.selectElement.removeEventListener('change', this.handleQualityChange);
		this.formatSelect.selectElement.removeEventListener('change', this.handleFormatChange);
		this.formatSelect.selectElement.removeEventListener('change', this.handleEstimateChange);
		this.frameCountInput.inputElement.removeEventListener('input', this.handleEstimateChange);
		this.frameRateInput.inputElement.removeEventListener('input', this.handleEstimateChange);
		super._onUnmount();
	}

	private syncTransparencyAvailability(): void {
		if (!this.transparencyInput.isMounted()) {
			return;
		}

		const isWebM = this.formatSelect.value === 'webm';
		this.transparencyInput.root.style.display = isWebM ? '' : 'none';
		this.transparencyInput.inputElement.disabled = !isWebM || this.isRecording();
		if (!isWebM) {
			this.transparencyInput.checked = false;
		}
	}
}
