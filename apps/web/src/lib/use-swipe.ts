"use client";

import type * as React from "react";
import { useRef } from "react";

export interface SwipePayload {
	axis: "x" | "y";
	dx: number;
	dy: number;
	vx: number;
	vy: number;
	duration: number;
}

export interface SwipeEndPayload extends SwipePayload {
	cancelled: boolean;
}

interface SwipeOptions {
	enabled?: boolean;
	threshold?: number;
	ignore?: (target: EventTarget | null) => boolean;
	onStart?: (payload: SwipePayload) => void;
	onMove?: (payload: SwipePayload) => void;
	onEnd?: (payload: SwipeEndPayload) => void;
}

interface GestureState {
	pointerId: number;
	startX: number;
	startY: number;
	lastX: number;
	lastY: number;
	startTime: number;
	lastTime: number;
	dx: number;
	dy: number;
	vx: number;
	vy: number;
	axis: "x" | "y" | null;
	locked: boolean;
	target: EventTarget | null;
	element: HTMLElement;
}

export function useSwipeGesture(options: SwipeOptions) {
	const stateRef = useRef<GestureState | null>(null);

	const onPointerDown = (event: React.PointerEvent) => {
		if (options.enabled === false) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;
		if (options.ignore?.(event.target)) return;
		if (!(event.currentTarget instanceof HTMLElement)) return;
		stateRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			lastX: event.clientX,
			lastY: event.clientY,
			startTime: event.timeStamp,
			lastTime: event.timeStamp,
			dx: 0,
			dy: 0,
			vx: 0,
			vy: 0,
			axis: null,
			locked: false,
			target: event.target,
			element: event.currentTarget,
		};
	};

	const onPointerMove = (event: React.PointerEvent) => {
		const state = stateRef.current;
		if (!state || state.pointerId !== event.pointerId) return;
		const dx = event.clientX - state.startX;
		const dy = event.clientY - state.startY;
		if (!state.locked) {
			const threshold = options.threshold ?? 10;
			if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
			state.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
			state.locked = true;
			try {
				state.element.setPointerCapture(event.pointerId);
			} catch {}
			options.onStart?.({
				axis: state.axis,
				dx,
				dy,
				vx: 0,
				vy: 0,
				duration: event.timeStamp - state.startTime,
			});
		}
		const elapsed = Math.max(event.timeStamp - state.lastTime, 1);
		const vx = (event.clientX - state.lastX) / elapsed;
		const vy = (event.clientY - state.lastY) / elapsed;
		state.lastX = event.clientX;
		state.lastY = event.clientY;
		state.lastTime = event.timeStamp;
		state.dx = dx;
		state.dy = dy;
		state.vx = vx;
		state.vy = vy;
		options.onMove?.({
			axis: state.axis ?? "x",
			dx,
			dy,
			vx,
			vy,
			duration: event.timeStamp - state.startTime,
		});
	};

	const finish = (event: React.PointerEvent, cancelled: boolean) => {
		const state = stateRef.current;
		if (!state || state.pointerId !== event.pointerId) return;
		stateRef.current = null;
		if (!state.locked) return;
		try {
			state.element.releasePointerCapture(event.pointerId);
		} catch {}
		const axis =
			state.axis ?? (Math.abs(state.dx) > Math.abs(state.dy) ? "x" : "y");
		options.onEnd?.({
			axis,
			dx: state.dx,
			dy: state.dy,
			vx: state.vx,
			vy: state.vy,
			duration: event.timeStamp - state.startTime,
			cancelled,
		});
	};

	return {
		onPointerDown,
		onPointerMove,
		onPointerUp: (event: React.PointerEvent) => finish(event, false),
		onPointerCancel: (event: React.PointerEvent) => finish(event, true),
	};
}
