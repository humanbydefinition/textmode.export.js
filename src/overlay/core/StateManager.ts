export type StateListener<TState> = (state: Readonly<TState>) => void;

export class StateManager<TState extends object> {
	private _state: TState;
	private readonly _listeners = new Set<StateListener<TState>>();

	constructor(initial: TState) {
		this._state = initial;
	}

	public _set(partial: Partial<TState>): void {
		const keys = Object.keys(partial) as (keyof TState)[];
		if (keys.length === 0) {
			return;
		}
		let changed = false;
		for (const key of keys) {
			if (this._state[key] !== partial[key]) {
				changed = true;
				break;
			}
		}
		if (!changed) {
			return;
		}
		this._state = Object.assign({}, this._state, partial);
		const snapshot = this.snapshot;
		for (const listener of [...this._listeners]) {
			try {
				listener(snapshot);
			} catch (error) {
				// eslint-disable-next-line no-console -- Isolate subscriber failures in overlay state updates.
				console.error('[textmode-export] State listener failed', error);
			}
		}
	}

	public _subscribe(listener: StateListener<TState>): () => void {
		this._listeners.add(listener);
		listener(this.snapshot);
		return () => {
			this._listeners.delete(listener);
		};
	}

	public _reset(state: TState): void {
		this._state = state;
		const snapshot = this.snapshot;
		for (const listener of [...this._listeners]) {
			listener(snapshot);
		}
	}

	public get snapshot(): Readonly<TState> {
		return Object.freeze({ ...this._state });
	}
}
