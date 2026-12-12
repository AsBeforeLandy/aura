import React, { useState } from 'react';
import { Button, Transfer, type TransferItem } from '@aura-react-comp/design';

interface MemberItem extends TransferItem {
  department: string;
}

const MEMBERS: MemberItem[] = [
  { key: 'u1', title: '林远', department: '架构组' },
  { key: 'u2', title: '周明', department: '设计组' },
  { key: 'u3', title: '陈悦', department: '前端组' },
  { key: 'u4', title: '许宁', department: '后端组' },
  { key: 'u5', title: '陆瑶', department: '测试组' },
];

/** 带搜索框、自定义渲染与自定义页脚 */
export default () => {
  const [targetKeys, setTargetKeys] = useState<string[]>(['u1']);

  return (
    <Transfer<MemberItem>
      dataSource={MEMBERS}
      targetKeys={targetKeys}
      titles={['候选成员', '项目组成员']}
      operations={['加入', '移出']}
      showSearch
      listStyle={{ width: 260, height: 340 }}
      filterOption={(input, item) =>
        `${item.title} ${item.department}`
          .toLowerCase()
          .includes(input.trim().toLowerCase())
      }
      render={(item) => `${item.title} · ${item.department}`}
      footer={({ direction }) => (
        <Button
          size="sm"
          variant="text"
          onClick={() => setTargetKeys(direction === 'left' ? ['u1'] : [])}
        >
          {direction === 'left' ? '重置默认' : '清空已选'}
        </Button>
      )}
      onChange={setTargetKeys}
    />
  );
};
