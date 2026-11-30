const assert = require("node:assert/strict");
const pool = require("../config/db");
const model = require("./applicationModels");
const MARK = `__TB__${Date.now()}`; // 测试数据专用公司名
const NO_ID = 2147483647;           // 假设不存在的 id

let passed = 0;
let failed = 0;

async function test(name, fn) {
    try {
        await fn();
        passed++;
        console.log("PASS", name);
    } catch (err) {
        failed++;
        console.log("FAIL", name);
        console.log("     ", err.message);
    }
}


async function addFixture() {
    const result = await pool.query(
        `INSERT INTO applications (company, position, applied_date, status)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [MARK, "Intern", "2026-11-20", "Applied"]
    );
    return result.rows[0].id;
}

async function cleanup() {
    await pool.query(
        "DELETE FROM applications WHERE company = $1 RETURNING id",
        [MARK]
    );
}

function checkRecord(row, expected) {
    assert.ok(row, "没有返回记录（检查 RETURNING 和 return）");
    assert.equal(typeof row.id, "number", "id 应该是数字（列类型用 INTEGER）");
    for (const [key, value] of Object.entries(expected)) {
        assert.equal(row[key], value, `字段 ${key} 不对，实际是 ${row[key]}`);
    }
}

async function countOfStatus(status) {
    const rows = await model.status_statistic();
    const found = rows.find(r => r.status === status);
    return found ? Number(found.count) : 0;
}

async function main() {
    try {
        await test("findAll: 字段名和日期格式", async () => {
            const id = await addFixture();
            const rows = await model.findAll();
            assert.ok(Array.isArray(rows), "应该返回数组");
            checkRecord(rows.find(r => r.id === id), {
                company: MARK, position: "Intern",
                appliedDate: "2026-11-20", link: null, status: "Applied",
            });
        });

        await test("findAll: 日期新的在前，同一天 id 大的在前", async () => {
            const rows = await model.findAll();
            for (let i = 1; i < rows.length; i++) {
                const a = rows[i - 1];
                const b = rows[i];
                const ok = a.appliedDate > b.appliedDate ||
                    (a.appliedDate === b.appliedDate && a.id > b.id);
                assert.ok(ok, `顺序不对：id ${a.id} 和 id ${b.id}`);
            }
        });

        await test("create: 返回新记录", async () => {
            const row = await model.create({
                company: MARK, position: "Backend",
                appliedDate: "2026-11-25",
                link: "https://example.com", status: "Offer",
            });
            checkRecord(row, {
                company: MARK, position: "Backend",
                appliedDate: "2026-11-25",
                link: "https://example.com", status: "Offer",
            });
        });

        await test("create: 不传 status 时为 Applied", async () => {
            const row = await model.create({
                company: MARK, position: "Dev",
                appliedDate: "2026-11-24", link: null,
            });
            checkRecord(row, { status: "Applied", link: null });
        });

        await test("updateStatus: 只改状态", async () => {
            const id = await addFixture();
            const row = await model.updateStatus(id, "Interviewing");
            checkRecord(row, {
                id, company: MARK, position: "Intern",
                appliedDate: "2026-11-20", status: "Interviewing",
            });
        });

        await test("updateStatus: id 不存在返回 undefined", async () => {
            assert.equal(await model.updateStatus(NO_ID, "Offer"), undefined);
        });

        await test("remove: 删掉指定记录，保留其他记录", async () => {
            const keep = await addFixture();
            const target = await addFixture();
            const row = await model.remove(target);
            assert.equal(row?.id, target, "应该返回被删记录的 id");
            const result = await pool.query(
                "SELECT id FROM applications WHERE id IN ($1, $2)",
                [keep, target]
            );
            assert.deepEqual(result.rows.map(r => r.id), [keep]);
        });

        await test("remove: id 不存在返回 undefined", async () => {
            assert.equal(await model.remove(NO_ID), undefined);
        });

        await test("status_statistic: 添加一条后数量加 1", async () => {
            const before = await countOfStatus("Applied");
            await addFixture();
            assert.equal(await countOfStatus("Applied"), before + 1);
        });

        await test("company_statistic: 公司数量正确", async () => {
            await cleanup();
            await addFixture();
            await addFixture();
            const rows = await model.company_statistic();
            const found = rows.find(r => r.company === MARK);
            assert.ok(found, "结果里要有 company 字段");
            assert.equal(Number(found.count), 2, "结果里要有正确的 count");
        });
    } finally {
        try {
            await cleanup();
        } finally {
            await pool.end();
        }
        console.log(`\n通过 ${passed}，失败 ${failed}`);
        if (failed > 0) process.exitCode = 1;
    }
}

main().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
