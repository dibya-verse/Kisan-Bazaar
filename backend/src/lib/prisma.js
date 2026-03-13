const path = require('path');
const { PrismaClient } = require('@prisma/client');

function getRuntimeDatabaseUrl() {
	const raw = process.env.DATABASE_URL;
	if (!raw) {
		return `file:${path.resolve(__dirname, '../../prisma/dev.sqlite')}`;
	}

	// Keep SQLite path aligned with Prisma CLI resolution (schema folder).
	if (raw.startsWith('file:./')) {
		const relativeFile = raw.slice('file:./'.length);
		return `file:${path.resolve(__dirname, '../../prisma', relativeFile)}`;
	}

	return raw;
}

const prisma = new PrismaClient({
	datasources: {
		db: {
			url: getRuntimeDatabaseUrl(),
		},
	},
});

module.exports = { prisma };
