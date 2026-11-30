const { describe, test, after } = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../config/db");
const { creatUser, deleteUser, updateUser, findUser } = require("./loginModels");

// 每次运行都用新的测试用户名，避免碰到真实用户
const stamp = Date.now();
const userA = `tb_a_${stamp}`;
const userB = `tb_b_${stamp}`;
const nobody = `tb_none_${stamp}`;

// 只检查返回的行里有没有这个值，不限定密码列叫什么
const hasValue = (row, value) => Object.values(row ?? {}).includes(value);

describe("loginModel", () => {
    // 即使测试失败，也清理本次的测试数据（不依赖你的 deleteUser）
    after(async () => {
        try {
            await pool.query("DELETE FROM login WHERE username IN ($1, $2)", [userA, userB]);
        } finally {
            await pool.end();
        }
    });

    test("1. creatUser：能创建用户并返回新记录", async () => {
        const a = await creatUser(userA, "fake_hash_a", "user");
        assert.ok(a, "应该返回新建的用户");
        assert.equal(a.username, userA);
        assert.equal(a.role, "user");

        const b = await creatUser(userB, "fake_hash_b", "user");
        assert.equal(b?.username, userB);
    });

    test("2. creatUser：重复的用户名应该报错", async () => {
        await assert.rejects(creatUser(userA, "other_hash", "user"), { code: "23505" });
    });

    test("3. creatUser：非法的 role 应该报错", async () => {
        await assert.rejects(creatUser(nobody, "fake_hash", "boss"), { code: "23514" });
    });

    test("4. findUser：能查到用户的密码哈希", async () => {
        const row = await findUser(userA);
        assert.ok(row, "应该查到用户");
        assert.ok(hasValue(row, "fake_hash_a"), "返回结果里应该有密码哈希");
    });

    test("5. findUser：用户不存在时返回 undefined", async () => {
        assert.equal(await findUser(nobody), undefined);
    });

    test("6. updateUser：只修改目标用户的密码", async () => {
        const updated = await updateUser(userA, "new_hash_a");
        assert.equal(updated?.username, userA);
        assert.ok(hasValue(await findUser(userA), "new_hash_a"), "A 的密码应该已修改");
        assert.ok(hasValue(await findUser(userB), "fake_hash_b"), "B 的密码不应该改变");
    });

    test("7. updateUser：用户不存在时返回 undefined", async () => {
        assert.equal(await updateUser(nobody, "x_hash"), undefined);
    });

    test("8. deleteUser：只删除目标用户", async () => {
        const deleted = await deleteUser(userA);
        assert.equal(deleted?.username, userA);
        assert.equal(await findUser(userA), undefined, "A 应该已被删除");
        assert.ok(await findUser(userB), "B 应该还在");
    });

    test("9. deleteUser：用户不存在时返回 undefined", async () => {
        assert.equal(await deleteUser(nobody), undefined);
    });
});