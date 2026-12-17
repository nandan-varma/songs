import { ChevronRight } from "lucide-react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuSub = MenuPrimitive.Sub;

const itemClass =
	"flex min-h-10 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors duration-100 ease-out outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-45 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

const panelClass =
	"menu-content z-50 min-w-48 max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] overflow-x-hidden overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl ring-1 ring-black/5 dark:ring-white/10";

export function DropdownMenuContent({
	className,
	...props
}: React.ComponentProps<typeof MenuPrimitive.Content>) {
	return (
		<MenuPrimitive.Portal>
			<MenuPrimitive.Content
				align="end"
				sideOffset={6}
				collisionPadding={8}
				className={cn(panelClass, className)}
				{...props}
			/>
		</MenuPrimitive.Portal>
	);
}

export function DropdownMenuItem({
	className,
	...props
}: React.ComponentProps<typeof MenuPrimitive.Item>) {
	return <MenuPrimitive.Item className={cn(itemClass, className)} {...props} />;
}

export function DropdownMenuSubTrigger({
	className,
	children,
	...props
}: React.ComponentProps<typeof MenuPrimitive.SubTrigger>) {
	return (
		<MenuPrimitive.SubTrigger
			className={cn(itemClass, "data-[state=open]:bg-accent", className)}
			{...props}
		>
			{children}
			<ChevronRight className="ml-auto !size-3.5" />
		</MenuPrimitive.SubTrigger>
	);
}

export function DropdownMenuSubContent({
	className,
	...props
}: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
	return (
		<MenuPrimitive.Portal>
			<MenuPrimitive.SubContent
				sideOffset={6}
				collisionPadding={8}
				className={cn(panelClass, className)}
				{...props}
			/>
		</MenuPrimitive.Portal>
	);
}

export function DropdownMenuSeparator() {
	return <MenuPrimitive.Separator className="-mx-1 my-1 h-px bg-border" />;
}
