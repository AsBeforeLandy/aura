import React, { useState } from 'react';
import { Affix, Button } from '@aura-react-comp/design';

/** 监听固钉状态变化回调 */
export default () => {
  const [affixed, setAffixed] = useState(false);

  return (
    <Affix offsetTop={24} onChange={setAffixed}>
      <Button variant={affixed ? 'primary' : 'default'}>
        {affixed ? '已固定于视口顶部' : '滚动页面至 24px 时触发固钉'}
      </Button>
    </Affix>
  );
};
