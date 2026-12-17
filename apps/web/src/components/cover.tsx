"use client";

import { Music2 } from "lucide-react";
import { useState } from "react";
import type { ImageLink } from "@/lib/models";
import { cn } from "@/lib/utils";

interface CoverProps {
	src: ImageLink[];
	alt: string;
	sizes: string;
	className?: string;
	priority?: boolean;
	motionSource?: string;
	motionTarget?: string;
}

const srcSet = (links: ImageLink[]) =>
	links
		.map(({ quality, url }) => `${url} ${Number.parseInt(quality, 10)}w`)
		.join(", ");

export function Cover({
	src,
	alt,
	sizes,
	className,
	priority,
	motionSource,
	motionTarget,
}: CoverProps) {
	const source = src.at(-1)?.url;
	const [failedSource, setFailedSource] = useState<string | null>(null);
	const showImage = Boolean(source) && failedSource !== source;

	return (
		<div
			data-np-source={motionSource}
			data-np-target={motionTarget}
			className={cn(
				"relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-black/5 ring-inset dark:ring-white/10",
				className,
			)}
		>
			{showImage ? (
				<img
					key={source}
					src={source}
					srcSet={srcSet(src)}
					sizes={sizes}
					draggable={false}
					alt={alt}
					width={640}
					height={640}
					loading={priority ? "eager" : "lazy"}
					decoding="async"
					onError={() => setFailedSource(source ?? null)}
					className="cover-zoom absolute inset-0 size-full object-cover"
				/>
			) : (
				<span
					aria-hidden
					className="absolute inset-0 grid place-items-center text-muted-foreground/50"
				>
					<Music2 className="size-[36%] max-h-16 max-w-16" strokeWidth={1.5} />
				</span>
			)}
		</div>
	);
}
