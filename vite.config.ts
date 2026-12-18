import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        babel({ presets: [reactCompilerPreset()] }),
        {
            name: "asp-offline-shell",
            apply: "build",
            writeBundle(options, bundle) {
                const dir = options.dir ?? "dist"
                const files = [...new Set([...Object.keys(bundle), "index.html", "logo.png", "manifest.json",
                    "img/icons-192.png", "img/icons-512.png", "img/icons-vector.svg", "img/cover.jpg"])]
                    .filter(file => !file.endsWith(".map") && file !== "sw.js").sort()
                const source = readFileSync("public/sw.js", "utf8")
                const hash = createHash("sha256").update(source)
                for (const file of files) hash.update(file).update(readFileSync(join(dir, file)))
                writeFileSync(join(dir, "sw.js"), source.replace("__ASP_VERSION__", hash.digest("hex").slice(0, 16))
                    .replace("/* ASP_ASSETS */ []", JSON.stringify(files)))
            },
        }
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
