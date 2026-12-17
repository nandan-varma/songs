"use client";

import { Check, type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type Theme, useTheme } from "@/lib/theme";

const OPTIONS: { value: Theme; label: string; icon: LucideIcon }[] = [
	{ value: "light", label: "Light", icon: Sun },
	{ value: "dark", label: "Dark", icon: Moon },
	{ value: "system", label: "System", icon: Monitor },
];

export function ThemeToggle({
	variant = "icon",
}: {
	variant?: "icon" | "row";
}) {
	const { theme, setTheme } = useTheme();
	const current = OPTIONS.find((option) => option.value === theme) ?? {
		value: "system" as Theme,
		label: "System",
		icon: Monitor,
	};
	const CurrentIcon = current.icon;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				{variant === "row" ? (
					<Button
						variant="ghost"
						aria-label={`Theme: ${current.label}`}
						className="h-10 w-full justify-start gap-3 px-2.5 text-sm font-medium text-muted-foreground hover:text-foreground"
					>
						<CurrentIcon className="size-[18px]" strokeWidth={1.9} />
						Theme
					</Button>
				) : (
					<Button
						variant="ghost"
						size="icon"
						aria-label={`Theme: ${current.label}`}
						title="Theme"
						className="text-muted-foreground hover:text-foreground"
					>
						<CurrentIcon className="size-[18px]" />
					</Button>
				)}
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align={variant === "row" ? "start" : "end"}
				side={variant === "row" ? "top" : "bottom"}
				sideOffset={8}
				className="min-w-40"
			>
				{OPTIONS.map(({ value, label, icon: Icon }) => (
					<DropdownMenuItem
						key={value}
						onSelect={() => setTheme(value)}
						className="justify-between gap-4"
					>
						<span className="flex items-center gap-2.5">
							<Icon className="size-4" />
							{label}
						</span>
						{theme === value && <Check className="!size-4 !text-foreground" />}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
