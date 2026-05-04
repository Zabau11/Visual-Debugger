import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ProcessResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
};

type CompileRequestBody = {
  code?: unknown;
  input?: unknown;
};

const MAX_CODE_SIZE = 200_000;

function runProcess(
  command: string,
  args: string[],
  options: { cwd: string; timeoutMs: number; stdin?: string },
): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      stdio: "pipe",
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, options.timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutChunks.push(chunk);
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderrChunks.push(chunk);
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        stdout: Buffer.concat(stdoutChunks).toString("utf8"),
        stderr: Buffer.concat(stderrChunks).toString("utf8"),
        exitCode: code ?? -1,
        timedOut,
      });
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

export async function POST(request: Request) {
  let tempDir: string | undefined;

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          stage: "compile",
          stdout: "",
          stderr: "",
          exitCode: -1,
          message: "Unauthorized.",
        },
        { status: 401 },
      );
    }

    const body = (await request.json()) as CompileRequestBody;
    const code = typeof body.code === "string" ? body.code : "";
    const input = typeof body.input === "string" ? body.input : "";

    if (code.trim().length === 0) {
      return NextResponse.json(
        {
          ok: false,
          stage: "compile",
          stdout: "",
          stderr: "",
          exitCode: -1,
          message: "Code is required.",
        },
        { status: 400 },
      );
    }

    if (code.length > MAX_CODE_SIZE) {
      return NextResponse.json(
        {
          ok: false,
          stage: "compile",
          stdout: "",
          stderr: "",
          exitCode: -1,
          message: `Code is too large. Max size is ${MAX_CODE_SIZE} characters.`,
        },
        { status: 413 },
      );
    }

    tempDir = await mkdtemp(join(tmpdir(), "elearning-cpp-"));
    const sourcePath = join(tempDir, "main.cpp");
    const binaryPath = join(tempDir, "main");

    await writeFile(sourcePath, code, "utf8");

    const compileResult = await runProcess("c++", ["-std=c++17", "-O2", "-pipe", sourcePath, "-o", binaryPath], {
      cwd: tempDir,
      timeoutMs: 12_000,
    });

    if (compileResult.timedOut) {
      return NextResponse.json(
        {
          ok: false,
          stage: "compile",
          stdout: compileResult.stdout,
          stderr: compileResult.stderr,
          exitCode: compileResult.exitCode,
          timedOut: true,
          message: "Compilation timed out.",
        },
        { status: 408 },
      );
    }

    if (compileResult.exitCode !== 0) {
      return NextResponse.json(
        {
          ok: false,
          stage: "compile",
          stdout: compileResult.stdout,
          stderr: compileResult.stderr,
          exitCode: compileResult.exitCode,
          message: "Compilation failed.",
        },
        { status: 400 },
      );
    }

    const runResult = await runProcess(binaryPath, [], {
      cwd: tempDir,
      timeoutMs: 7_000,
      stdin: input,
    });

    if (runResult.timedOut) {
      return NextResponse.json(
        {
          ok: false,
          stage: "run",
          stdout: runResult.stdout,
          stderr: runResult.stderr,
          exitCode: runResult.exitCode,
          timedOut: true,
          message: "Execution timed out.",
        },
        { status: 408 },
      );
    }

    return NextResponse.json({
      ok: true,
      stage: "run",
      stdout: runResult.stdout,
      stderr: runResult.stderr,
      exitCode: runResult.exitCode,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json(
      {
        ok: false,
        stage: "compile",
        stdout: "",
        stderr: "",
        exitCode: -1,
        message,
      },
      { status: 500 },
    );
  } finally {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
    }
  }
}
