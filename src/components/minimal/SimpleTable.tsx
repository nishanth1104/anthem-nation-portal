interface SimpleTableProps {
    headers: string[];
    rows: (string | React.ReactNode)[][];
}

export function SimpleTable({ headers, rows }: SimpleTableProps) {
    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
                <thead>
                    <tr className="border-b border-gray-100">
                        {headers.map((header, i) => (
                            <th key={i} className="py-4 font-medium text-gray-500">
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0">
                            {row.map((cell, j) => (
                                <td key={j} className="py-4">
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
