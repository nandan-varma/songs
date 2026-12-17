"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Track } from "@/lib/models";
import { useLibrary } from "@/lib/stores/library";

interface CreatePlaylistDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	firstTrack?: Track;
	playlist?: { id: string; name: string };
}

export function CreatePlaylistDialog({
	open,
	onOpenChange,
	firstTrack,
	playlist,
}: CreatePlaylistDialogProps) {
	const createPlaylist = useLibrary((s) => s.createPlaylist);
	const renamePlaylist = useLibrary((s) => s.renamePlaylist);
	const [name, setName] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);
	const editing = Boolean(playlist);

	useEffect(() => {
		if (!open) return;
		setName(playlist?.name ?? "");
		const frame = requestAnimationFrame(() => {
			inputRef.current?.focus();
			inputRef.current?.select();
		});
		return () => cancelAnimationFrame(frame);
	}, [open, playlist?.name]);

	const changeOpen = (next: boolean) => {
		if (!next) setName("");
		onOpenChange(next);
	};

	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) return;
		if (playlist) {
			renamePlaylist(playlist.id, trimmed);
			toast.success(`Renamed to “${trimmed}”`);
		} else {
			createPlaylist(trimmed, firstTrack);
			toast.success(`Created “${trimmed}”`);
		}
		changeOpen(false);
	};

	return (
		<Dialog open={open} onOpenChange={changeOpen}>
			<DialogContent>
				<div className="space-y-1.5">
					<DialogTitle className="text-base font-semibold tracking-tight">
						{editing ? "Rename playlist" : "New playlist"}
					</DialogTitle>
					<DialogDescription className="text-sm text-muted-foreground">
						{editing
							? "Choose a new name for this playlist."
							: "Give it a name. You can add songs right after."}
					</DialogDescription>
				</div>
				<form onSubmit={submit} className="grid gap-4">
					<div className="space-y-2">
						<label
							htmlFor="playlist-name"
							className="text-[13px] font-medium text-muted-foreground"
						>
							Name
						</label>
						<Input
							ref={inputRef}
							id="playlist-name"
							name="playlist-name"
							autoComplete="off"
							value={name}
							onChange={(event) => setName(event.target.value)}
							placeholder="Late night drive…"
						/>
					</div>
					<div className="flex justify-end gap-2">
						<DialogClose asChild>
							<Button type="button" variant="ghost">
								Cancel
							</Button>
						</DialogClose>
						<Button type="submit" disabled={!name.trim()}>
							{editing ? "Save" : "Create"}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
