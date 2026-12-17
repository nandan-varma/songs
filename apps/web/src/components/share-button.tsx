"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {}
	const field = document.createElement("textarea");
	field.value = text;
	field.setAttribute("readonly", "");
	field.style.position = "fixed";
	field.style.opacity = "0";
	document.body.appendChild(field);
	field.select();
	let copied = false;
	try {
		copied = document.execCommand("copy");
	} catch {}
	field.remove();
	return copied;
}

export async function shareLink(title: string, path: string) {
	const url = new URL(path, window.location.origin).toString();
	if (navigator.share) {
		try {
			await navigator.share({ title, url });
			return;
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
		}
	}
	if (await copyText(url)) {
		toast.success("Link copied");
		return;
	}
	toast.error("Couldn’t copy this link");
}

export function ShareButton({
	title,
	path,
	className,
}: {
	title: string;
	path: string;
	className?: string;
}) {
	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label={`Share ${title}`}
			onClick={() => void shareLink(title, path)}
			className={cn("text-muted-foreground hover:text-foreground", className)}
		>
			<Share2 />
		</Button>
	);
}
