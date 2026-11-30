const pool = require("./db");

async function main() {
    try {
        const result = await pool.query("SELECT COUNT(*) FROM applications");

        console.log("Sucess");
        console.log(result.rows);
    } catch (err) {
        console.error("Fail:", err);
    } finally {
        await pool.end(); 
    }
}

main();