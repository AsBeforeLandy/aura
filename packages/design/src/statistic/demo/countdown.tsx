import React, { useState } from 'react';
import { Button, Space, Statistic, Tag } from '@aura-react-comp/design';

const { Countdown } = Statistic;

/** 倒计时示例：默认时分秒、自定义中文格式与归零重置。 */
export default () => {
  const [deadline, setDeadline] = useState(
    () => Date.now() + 1000 * 60 * 60 * 2,
  );
  const [shortDeadline, setShortDeadline] = useState(
    () => Date.now() + 1000 * 10,
  );
  const [finished, setFinished] = useState(false);

  const handleRestart = () => {
    setFinished(false);
    setShortDeadline(Date.now() + 1000 * 10);
  };

  return (
    <Space size="lg" wrap>
      <Countdown title="活动截止" value={deadline} />
      <Countdown
        title="含天数格式"
        value={deadline + 1000 * 60 * 60 * 48}
        format="D [天] HH [时] mm [分] ss [秒]"
      />
      <Space direction="vertical" size="sm">
        <Countdown
          title="10 秒体验倒计时"
          value={shortDeadline}
          format="mm:ss.SSS"
          onFinish={() => setFinished(true)}
          suffix={finished ? <Tag variant="success">已完成</Tag> : undefined}
        />
        <Space size="sm" wrap>
          <Button size="sm" onClick={handleRestart}>
            重新计时
          </Button>
          <Button
            size="sm"
            variant="default"
            onClick={() => setDeadline(Date.now() + 1000 * 60 * 60 * 2)}
          >
            重置 2 小时
          </Button>
        </Space>
      </Space>
    </Space>
  );
};
