import { cn } from "@/lib/utils";

export function Segmented<T extends string>({
	value,
	options,
	onChange,
	label,
}: {
	value: T;
	options: readonly { value: T; label: string }[];
	onChange: (value: T) => void;
	label: string;
}) {
	return (
		<fieldset className="m-0 min-w-0 border-0 p-0">
			<legend className="sr-only">{label}</legend>
			<div className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-secondary p-1">
				{options.map((option) => {
					const active = option.value === value;
					return (
						<button
							key={option.value}
							type="button"
							aria-pressed={active}
							onClick={() => onChange(option.value)}
							className={cn(
								"h-10 shrink-0 cursor-pointer rounded-full px-4 text-[13px] font-medium transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.97]",
								active
									? "bg-primary text-primary-foreground"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{option.label}
						</button>
					);
				})}
			</div>
		</fieldset>
	);
}
