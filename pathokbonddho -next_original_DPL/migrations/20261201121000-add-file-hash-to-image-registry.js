'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tableInfo = await queryInterface.describeTable('image_registry');

    if (!tableInfo.fileHash) {
      await queryInterface.addColumn('image_registry', 'fileHash', {
        type: Sequelize.STRING(64),
        allowNull: true,
      });
    }

    const indexes = await queryInterface.showIndex('image_registry');
    const indexNames = indexes.map(i => i.name);

    if (!indexNames.includes('idx_image_registry_fileHash')) {
      await queryInterface.addIndex('image_registry', ['fileHash'], {
        name: 'idx_image_registry_fileHash',
      });
    }

    if (!indexNames.includes('idx_image_registry_filePath')) {
      await queryInterface.addIndex('image_registry', ['filePath'], {
        name: 'idx_image_registry_filePath',
      });
    }
  },

  down: async (queryInterface) => {
    const indexes = await queryInterface.showIndex('image_registry');
    const indexNames = indexes.map(i => i.name);

    if (indexNames.includes('idx_image_registry_fileHash')) {
      await queryInterface.removeIndex('image_registry', 'idx_image_registry_fileHash');
    }
    if (indexNames.includes('idx_image_registry_filePath')) {
      await queryInterface.removeIndex('image_registry', 'idx_image_registry_filePath');
    }

    const tableInfo = await queryInterface.describeTable('image_registry');
    if (tableInfo.fileHash) {
      await queryInterface.removeColumn('image_registry', 'fileHash');
    }
  },
};
