'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tableInfo = await queryInterface.describeTable('news');

    if (!tableInfo.views) {
      await queryInterface.addColumn('news', 'views', {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      });
    }

    const indexes = await queryInterface.showIndex('news');
    const indexNames = indexes.map(i => i.name);

    if (!indexNames.includes('idx_news_status_views_created')) {
      await queryInterface.addIndex('news', ['status', 'views', 'createdAt'], {
        name: 'idx_news_status_views_created',
      });
    }
  },

  down: async (queryInterface) => {
    const indexes = await queryInterface.showIndex('news');
    const indexNames = indexes.map(i => i.name);

    if (indexNames.includes('idx_news_status_views_created')) {
      await queryInterface.removeIndex('news', 'idx_news_status_views_created');
    }
  },
};
