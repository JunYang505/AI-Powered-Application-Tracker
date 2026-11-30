function notEmpty(value) {
    return typeof value === "string" && value.trim() !== "";
}

module.exports = notEmpty;