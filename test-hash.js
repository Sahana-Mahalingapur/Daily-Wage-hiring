const bcrypt = require('bcryptjs');

const hash = "$2b$10$Q5oQV33SO0VELvND27VhN.CWSl1bDdOl.5TJoyrsFuQgESHjZA36y";
const attempts = ["pass", "1234", "test", "0000", "word", "1111", "2222", "12345", "123456", "password"];

async function check() {
    for (const pwd of attempts) {
        if (await bcrypt.compare(pwd, hash)) {
            console.log("Matched password:", pwd);
            return;
        }
    }
    console.log("None matched");
}
check();
