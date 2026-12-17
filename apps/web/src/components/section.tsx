export function Section({
	title,
	action,
	children,
}: {
	title: string;
	action?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-2">
			<div className="flex min-h-8 items-center justify-between gap-2">
				<h2 className="text-base font-semibold tracking-tight">{title}</h2>
				{action}
			</div>
			{children}
		</section>
	);
}
