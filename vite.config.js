import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dsaRunner from "./server/runner.js";

export default defineConfig({ plugins: [react(), dsaRunner()] });
