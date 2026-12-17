export function DetailLayout({
	header,
	children,
}: {
	header: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10">
			<div className="min-w-0 lg:sticky lg:top-20">{header}</div>
			<div className="min-w-0 space-y-7">{children}</div>
		</div>
	);
}
