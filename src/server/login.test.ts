import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { loginAdmin, loginMahasiswa } from "@/server/login";

const mocks = vi.hoisted(() => ({
  db: { from: vi.fn(), rpc: vi.fn() },
  auth: { createSessionToken: vi.fn(), setSessionCookie: vi.fn() },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: mocks.db }));
vi.mock("@/server/auth", () => mocks.auth);
vi.mock("node:crypto", () => ({ randomUUID: vi.fn() }));

const passwordHash = bcrypt.hashSync("correct-password", 4);

type Student = {
  npm: string;
  password_hash: string;
  status_mhs: string;
  gagal_login: number;
  blokir_login_sampai: string | null;
  session_token: string | null;
  jumlah_pelanggaran?: number;
};

type Admin = {
  username: string;
  display_name: string | null;
  code_name: string | null;
  must_change_password: boolean;
  password_hash: string;
  gagal_login: number;
  blokir_login_sampai: string | null;
  session_token: string | null;
};

function makeDatabaseFixture(student?: Student, admin?: Admin) {
  const state = { student, admin, violationLogs: [] as string[] };

  mocks.db.from.mockImplementation((table: "mahasiswa" | "admin") => ({
    select: () => ({
      eq: (_column: string, identity: string) => ({
        maybeSingle: async () => ({
          data: table === "mahasiswa"
            ? state.student?.npm === identity ? state.student : null
            : state.admin?.username === identity ? state.admin : null,
          error: null,
        }),
      }),
    }),
    update: (values: Record<string, unknown>) => ({
      eq: async (column: string, identity: string) => {
        const row = table === "mahasiswa" ? state.student : state.admin;
        if (row && (row as unknown as Record<string, unknown>)[column] === identity) Object.assign(row, values);
        return { error: null };
      },
    }),
  }));

  mocks.db.rpc.mockImplementation(async (name: string, args: { p_npm: string }) => {
    if (name === "lock_student_on_duplicate_login" && state.student?.npm === args.p_npm && state.student.status_mhs === "MENGERJAKAN") {
      state.student.status_mhs = "TERKUNCI";
      state.student.jumlah_pelanggaran = (state.student.jumlah_pelanggaran ?? 0) + 1;
      state.violationLogs.push("LOGIN_GANDA");
    }
    return { error: null };
  });

  return state;
}

function studentFixture(status_mhs = "BELUM_MULAI"): Student {
  return {
    npm: "12345678",
    password_hash: passwordHash,
    status_mhs,
    gagal_login: 0,
    blokir_login_sampai: null,
    session_token: "old-session",
    jumlah_pelanggaran: 0,
  };
}

function adminFixture(): Admin {
  return {
    username: "admin",
    display_name: "Admin",
    code_name: "ADM",
    must_change_password: true,
    password_hash: passwordHash,
    gagal_login: 0,
    blokir_login_sampai: null,
    session_token: "old-admin-session",
  };
}

describe("login handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(randomUUID).mockReturnValue("12345678-1234-1234-1234-123456789012");
    mocks.auth.createSessionToken.mockResolvedValue("signed-jwt");
    mocks.auth.setSessionCookie.mockResolvedValue(undefined);
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-01-01T12:00:00.000Z"));
  });

  it("accepts valid student and admin credentials and issues role-specific sessions", async () => {
    const studentState = makeDatabaseFixture(studentFixture(), adminFixture());
    expect(await loginMahasiswa("12345678", "correct-password")).toEqual({ ok: true });
    expect(studentState.student?.session_token).toBe("12345678-1234-1234-1234-123456789012");
    expect(mocks.auth.setSessionCookie).toHaveBeenCalledWith("mahasiswa", "signed-jwt");

    const adminState = makeDatabaseFixture(undefined, adminFixture());
    await expect(loginAdmin("admin", "correct-password")).resolves.toEqual({
      ok: true,
      admin: { display_name: "Admin", code_name: "ADM", must_change_password: true },
    });
    expect(adminState.admin?.session_token).toBe("12345678-1234-1234-1234-123456789012");
    expect(mocks.auth.setSessionCookie).toHaveBeenLastCalledWith("admin", "signed-jwt");
  });

  it("rejects incorrect credentials with the same generic error for either role", async () => {
    makeDatabaseFixture(studentFixture(), adminFixture());
    await expect(loginMahasiswa("12345678", "wrong-password")).resolves.toEqual({ ok: false, status: 401, error: "INVALID_CREDENTIALS" });
    makeDatabaseFixture(undefined, adminFixture());
    await expect(loginAdmin("admin", "wrong-password")).resolves.toEqual({ ok: false, status: 401, error: "INVALID_CREDENTIALS" });
  });

  it("applies the 60-second lockout policy to admin accounts too", async () => {
    const state = makeDatabaseFixture(undefined, adminFixture());
    if (state.admin) state.admin.gagal_login = 4;
    await expect(loginAdmin("admin", "wrong-password")).resolves.toMatchObject({ ok: false, status: 401 });
    expect(state.admin?.blokir_login_sampai).toBe(new Date(Date.parse("2026-01-01T12:00:00.000Z") + 60_000).toISOString());
    await expect(loginAdmin("admin", "correct-password")).resolves.toEqual({ ok: false, status: 429, error: "LOGIN_BLOCKED" });
  });

  it("locks after the fifth student failure for 60 seconds and rejects during lockout", async () => {
    const state = makeDatabaseFixture(studentFixture());
    if (state.student) state.student.gagal_login = 4;
    await expect(loginMahasiswa("12345678", "wrong-password")).resolves.toMatchObject({ ok: false, status: 401 });
    expect(state.student?.blokir_login_sampai).toBe(new Date(Date.parse("2026-01-01T12:00:00.000Z") + 60_000).toISOString());
    await expect(loginMahasiswa("12345678", "correct-password")).resolves.toEqual({ ok: false, status: 429, error: "LOGIN_BLOCKED" });
  });

  it("rotates the session token on second login, invalidating the old session", async () => {
    const state = makeDatabaseFixture(studentFixture());
    vi.mocked(randomUUID)
      .mockReturnValueOnce("11111111-1111-1111-1111-111111111111")
      .mockReturnValueOnce("22222222-2222-2222-2222-222222222222");
    await loginMahasiswa("12345678", "correct-password");
    expect(state.student?.session_token).toBe("11111111-1111-1111-1111-111111111111");
    await loginMahasiswa("12345678", "correct-password");
    expect(state.student?.session_token).toBe("22222222-2222-2222-2222-222222222222");
  });

  it("locks a student already taking the exam and records duplicate-login violation", async () => {
    const state = makeDatabaseFixture(studentFixture("MENGERJAKAN"));
    await loginMahasiswa("12345678", "correct-password");
    expect(mocks.db.rpc).toHaveBeenCalledWith("lock_student_on_duplicate_login", { p_npm: "12345678" });
    expect(state.student?.status_mhs).toBe("TERKUNCI");
    expect(state.student?.jumlah_pelanggaran).toBe(1);
    expect(state.violationLogs).toEqual(["LOGIN_GANDA"]);
  });

  it("keeps a completed student completed after login", async () => {
    const state = makeDatabaseFixture(studentFixture("SELESAI"));
    await loginMahasiswa("12345678", "correct-password");
    expect(state.student?.status_mhs).toBe("SELESAI");
    expect(mocks.db.rpc).not.toHaveBeenCalled();
  });
});

afterEach(() => vi.restoreAllMocks());
