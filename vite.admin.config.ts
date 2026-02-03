import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
    server: {
        host: "::",
        port: 8081,
        hmr: {
            overlay: false,
        },
    },
    plugins: [
        react(),
        mode === "development" && componentTagger(),
        {
            name: 'rewrite-to-admin-html',
            configureServer(server) {
                server.middlewares.use((req, res, next) => {
                    // For SPA routing: serve admin.html for all non-asset routes
                    const url = req.url || '';
                    const isAsset = url.includes('.') && !url.endsWith('.html');
                    const isViteInternal = url.startsWith('/@') || url.startsWith('/__');
                    
                    if (!isAsset && !isViteInternal) {
                        req.url = '/admin.html';
                    }
                    next();
                });
            }
        }
    ].filter(Boolean),
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "src"),
        },
    },
}));
