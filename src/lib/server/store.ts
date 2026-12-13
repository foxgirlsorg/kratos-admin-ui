import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { env } from "./env";

export const dataPath = (...parts: string[]) => path.join(env.dataDir, ...parts);

export function readJson<T>(name: string, fallback: T): T {
	try {
		return JSON.parse(readFileSync(dataPath(name), "utf8")) as T;
	} catch {
		return fallback;
	}
}

export function writeData(name: string, content: string | Buffer) {
	const target = dataPath(name);
	mkdirSync(path.dirname(target), { recursive: true });
	writeFileSync(`${target}.tmp`, content);
	renameSync(`${target}.tmp`, target);
}

export const removeData = (name: string) => rmSync(dataPath(name), { force: true });

export const writeJson = (name: string, value: unknown) => writeData(name, JSON.stringify(value, null, 2));
