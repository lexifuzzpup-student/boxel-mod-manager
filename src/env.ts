import { existsSync, readFileSync } from "node:fs";

export namespace env {
    export function string(name: string, defaultValue?: string | (() => string)): string {
        let value = process.env[name] ?? (typeof defaultValue == "function" ? defaultValue() : defaultValue);

        if(value === undefined) throw new ReferenceError(`Environment variable ${name} not set`);

        return value;
    }
    export function stringOptional(name: string): string | undefined {
        return process.env[name];
    }
    export function number(name: string, defaultValue?: number | (() => number)): number {
        let value = process.env[name] ?? (typeof defaultValue == "function" ? defaultValue() : defaultValue);

        if(value === undefined) throw new ReferenceError(`Environment variable ${name} not set`);
        if(!isFinite(+value)) throw new TypeError(`Environment variable ${name} is not a number (got "${value}")`);

        return +value;
    }
    export function numberOptional(name: string): number | undefined {
        let value = process.env[name];

        if(value === undefined) return;
        if(!isFinite(+value)) throw new TypeError(`Environment variable ${name} is not a number (got "${value}")`);

        return +value;
    }
    export namespace file {
        export function string(filePath: string, defaultValue?: string | (() => string)): string {
            if(!existsSync(filePath)) {
                if(defaultValue) return typeof defaultValue == "function" ? defaultValue() : defaultValue;
                else throw new ReferenceError(`File ${filePath} not found`);
            }

            return readFileSync(filePath, "utf-8").toString();
        }
        export function stringOptional(filePath: string): string | undefined {
            if(!existsSync(filePath)) return;
            
            return readFileSync(filePath, "utf-8").toString();
        }
        export function number(filePath: string, defaultValue?: number | (() => number)): number {
            if(!existsSync(filePath)) {
                if(defaultValue) return typeof defaultValue == "function" ? defaultValue() : defaultValue;
                else throw new ReferenceError(`File ${filePath} not found`);
            }

            const contents = readFileSync(filePath, "utf-8").toString();
            if(!isFinite(+contents)) throw new TypeError(`File ${filePath} does not contain a number (got "${contents}")`);

            return +contents;
        }
        export function numberOptional(filePath: string): number | undefined {
            if(!existsSync(filePath)) return;

            const contents = readFileSync(filePath, "utf-8").toString();
            if(!isFinite(+contents)) throw new TypeError(`File ${filePath} does not contain a number (got "${contents}")`);

            return +contents;
        }
    }

    export namespace orFile {
        export function string(name: string, defaultValue?: string | (() => string)): string {
            const filePath = env.stringOptional(name + "_FILE");
            if(filePath != null) return env.string(filePath, defaultValue);

            return env.string(name, defaultValue);
        }
        export function stringOptional(name: string): string | undefined {
            const filePath = env.stringOptional(name + "_FILE");
            if(filePath != null) return env.file.stringOptional(filePath);

            return env.stringOptional(name);
        }
        export function number(name: string, defaultValue?: number | (() => number)): number {
            const filePath = env.stringOptional(name + "_FILE");
            if(filePath != null) return env.number(filePath, defaultValue);

            return env.number(name, defaultValue);
        }
        export function numberOptional(name: string): number | undefined {
            const filePath = env.stringOptional(name + "_FILE");
            if(filePath != null) return env.file.numberOptional(filePath);

            return env.numberOptional(name);
        }
    }
};