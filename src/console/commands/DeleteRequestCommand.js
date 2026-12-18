/**
 * DeleteRequestCommand - حذف Request class
 */

const BaseCommand = require('./BaseCommand');
const fs = require('fs');
const path = require('path');

class DeleteRequestCommand extends BaseCommand {
    handle(args) {
        if (!args || args.length === 0) {
            console.error('\x1b[31mError: Request name is required\x1b[0m');
            console.log('Example: node artisanJs delete:request UserRequest');
            console.log('Example: node artisanJs delete:request Auth/LoginRequest');
            return;
        }

        const name = args[0];
        const parsed = this.parseName(name);

        // Check if file exists
        if (!fs.existsSync(parsed.filePath)) {
            console.log('\x1b[33mWarning: File does not exist: ' + parsed.filePath + '\x1b[0m');
            return;
        }

        // Delete file
        try {
            fs.unlinkSync(parsed.filePath);
            console.log('\x1b[32m✅ Request deleted successfully: ' + parsed.filePath + '\x1b[0m');
        } catch (error) {
            console.error('\x1b[31mError: Failed to delete file: ' + error.message + '\x1b[0m');
        }
    }
}

module.exports = DeleteRequestCommand;
