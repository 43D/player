import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        babel({ presets: [reactCompilerPreset()] })
    ],
    base: "/player/",
    build: {
        rolldownOptions: {
            output: {
                codeSplitting: {
                    groups: [{ name: "translations", test: /[\\/]src[\\/]i18n[\\/]/ }],
                },
            },
        },
    },
    server: {
        proxy: {
            // Only the public ANN XML endpoint is needed by the development server.
            "^/player/ann-api\\?": {
                target: "https://cdn.animenewsnetwork.com",
                changeOrigin: true,
                configure(proxy) {
                    proxy.on("proxyReq", request => {
                        // Keep local and tunnel credentials out of the upstream request.
                        for (const name of request.getHeaderNames()) {
                            if (!["host", "accept", "accept-encoding", "user-agent"].includes(name)) {
                                request.removeHeader(name);
                            }
                        }
                    });
                },
                rewrite: path => path.replace(/^\/player\/ann-api/, "/encyclopedia/api.xml"),
            },
        },
    },
    css: {
        preprocessorOptions: {
            scss: {
                quietDeps: true
            }
        }
    }
})
