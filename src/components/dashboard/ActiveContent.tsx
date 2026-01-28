export interface Asset {
  id: string;
  name: string;
  type: string;
  status: 'Submitted' | 'Editing' | 'Delivered';
  lastUpdated: string;
}

interface ActiveContentProps {
  assets: Asset[];
}

export function ActiveContent({ assets }: ActiveContentProps) {
  return (
    <section>
      <h2 className="text-xs text-muted-foreground uppercase tracking-wider mb-6">
        Active Content
      </h2>

      {assets.length === 0 ? (
        <div className="border border-border p-8">
          <p className="text-sm text-muted-foreground">No active content</p>
        </div>
      ) : (
        <div className="border border-border">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-3 font-normal">
                  Asset Name
                </th>
                <th className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-3 font-normal">
                  Type
                </th>
                <th className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-3 font-normal">
                  Status
                </th>
                <th className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-3 font-normal">
                  Last Updated
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset, index) => (
                <tr 
                  key={asset.id}
                  className={index !== assets.length - 1 ? 'border-b border-border' : ''}
                >
                  <td className="text-sm px-4 py-3">{asset.name}</td>
                  <td className="text-sm px-4 py-3">{asset.type}</td>
                  <td className="text-sm px-4 py-3">{asset.status}</td>
                  <td className="text-sm text-muted-foreground px-4 py-3">{asset.lastUpdated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
