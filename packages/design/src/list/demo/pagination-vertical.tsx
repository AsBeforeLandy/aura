import React from 'react';
import { Avatar, List, Space, Tag } from '@aura-react-comp/design';
import { StarEmpty, ThumbUp } from '@aura-react-comp/icons';

interface ArticleItem {
  id: number;
  title: string;
  summary: string;
  content: string;
  tag: string;
  stars: number;
  likes: number;
}

const articles: ArticleItem[] = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  title: `Aura 设计体系实践指南 #${i + 1}`,
  summary: '聚焦主题令牌、可访问性键盘导航与高性能渲染最佳实践',
  content:
    '通过统一的设计令牌体系、标准化浮层底座与声明式组合模式，在复杂中后台与 AI 场景中保持一致的视觉体验与极速响应。',
  tag: i % 2 === 0 ? '架构设计' : '性能优化',
  stars: 120 + i * 17,
  likes: 85 + i * 9,
}));

/** 竖排图文列表、右侧扩展区域与内置分页。 */
export default () => (
  <List<ArticleItem>
    itemLayout="vertical"
    size="lg"
    rowKey="id"
    dataSource={articles}
    pagination={{
      defaultPageSize: 3,
      position: 'bottom',
      align: 'end',
    }}
    renderItem={(item) => (
      <List.Item
        actions={[
          <Space key="star" size="sm" align="center" wrap>
            <StarEmpty size={14} />
            <span>{item.stars}</span>
          </Space>,
          <Space key="like" size="sm" align="center" wrap>
            <ThumbUp size={14} />
            <span>{item.likes}</span>
          </Space>,
        ]}
        extra={
          <div
            style={{
              width: 140,
              height: 88,
              borderRadius: 'var(--aura-radius-md)',
              background: 'var(--aura-bg-tertiary)',
              border: '1px solid var(--aura-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--aura-text-secondary)',
              fontSize: 'var(--aura-font-size-xs)',
            }}
          >
            文章配图 #{item.id}
          </div>
        }
      >
        <List.Item.Meta
          avatar={<Avatar variant="primary">A</Avatar>}
          title={
            <Space size="sm" align="center" wrap>
              <span>{item.title}</span>
              <Tag variant="primary">{item.tag}</Tag>
            </Space>
          }
          description={item.summary}
        />
        <div>{item.content}</div>
      </List.Item>
    )}
  />
);
