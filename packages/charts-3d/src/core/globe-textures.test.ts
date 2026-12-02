import { describe, expect, it, vi } from 'vitest';
import {
  GLOBE_TEXTURE_FILES,
  createProceduralEarthTextures,
  isSafeTextureUrl,
  resolveGlobeTextures,
} from './globe-textures';

describe('isSafeTextureUrl', () => {
  it.each([
    '/aura/textures/earth/earth_atmos_2048.jpg',
    './earth.jpg',
    '../textures/earth.png',
    'https://example.com/earth.jpg?v=1',
    'http://localhost:8000/earth.jpg',
    'blob:https://example.com/550e8400-e29b-41d4-a716-446655440000',
    'data:image/png;base64,iVBORw0KGgo=',
  ])('允许合法贴图地址 %s', (url) => {
    expect(isSafeTextureUrl(url)).toBe(true);
  });

  it.each([
    undefined,
    '',
    '   ',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'ftp://example.com/earth.jpg',
    'https://',
    'https://example.com/a\nb.jpg',
  ])('拦截空值、畸形或不安全协议 %s', (url) => {
    expect(isSafeTextureUrl(url)).toBe(false);
  });
});

describe('createProceduralEarthTextures', () => {
  it('Canvas 2D 上下文可用时生成地表、高光与云层纹理并支持完整 dispose', () => {
    const gradient = { addColorStop: vi.fn() };
    const mockCtx = {
      createLinearGradient: vi.fn(() => gradient),
      createRadialGradient: vi.fn(() => gradient),
      fillRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      arc: vi.fn(),
      fillStyle: '',
      shadowColor: '',
      shadowBlur: 0,
    };
    const spy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);

    const textures = createProceduralEarthTextures(128, 64);
    expect(textures).not.toBeNull();
    expect(textures?.map).toBeDefined();
    expect(textures?.specularMap).toBeDefined();
    expect(textures?.cloudsMap).toBeDefined();
    expect(mockCtx.fill).toHaveBeenCalled();

    const mapDispose = vi.spyOn(textures!.map, 'dispose');
    const specDispose = vi.spyOn(textures!.specularMap, 'dispose');
    const cloudDispose = vi.spyOn(textures!.cloudsMap, 'dispose');
    textures!.dispose();
    expect(mapDispose).toHaveBeenCalledTimes(1);
    expect(specDispose).toHaveBeenCalledTimes(1);
    expect(cloudDispose).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });

  it('Canvas 2D 不可用时安全返回 null', () => {
    const spy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);
    expect(createProceduralEarthTextures(64, 32)).toBeNull();
    spy.mockRestore();
  });
});

describe('resolveGlobeTextures & GLOBE_TEXTURE_FILES', () => {
  it('默认无参数时全部槽位返回 undefined（走内置程序化地球材质）', () => {
    expect(GLOBE_TEXTURE_FILES).toEqual({
      map: 'earth_atmos_2048.jpg',
      normalMap: 'earth_normal_2048.jpg',
      specularMap: 'earth_specular_2048.jpg',
      cloudsMap: 'earth_clouds_1024.png',
    });
    expect(resolveGlobeTextures()).toEqual({
      map: undefined,
      normalMap: undefined,
      bumpMap: undefined,
      specularMap: undefined,
      cloudsMap: undefined,
    });
  });

  it('传入相对与根路径 textureBaseUrl 时自动拼接 4 张标准贴图', () => {
    expect(resolveGlobeTextures(undefined, '/textures/earth')).toEqual({
      map: '/textures/earth/earth_atmos_2048.jpg',
      normalMap: '/textures/earth/earth_normal_2048.jpg',
      bumpMap: undefined,
      specularMap: '/textures/earth/earth_specular_2048.jpg',
      cloudsMap: '/textures/earth/earth_clouds_1024.png',
    });

    expect(resolveGlobeTextures(undefined, './earth')).toEqual({
      map: './earth/earth_atmos_2048.jpg',
      normalMap: './earth/earth_normal_2048.jpg',
      bumpMap: undefined,
      specularMap: './earth/earth_specular_2048.jpg',
      cloudsMap: './earth/earth_clouds_1024.png',
    });

    expect(resolveGlobeTextures(undefined, '/')).toEqual({
      map: '/earth_atmos_2048.jpg',
      normalMap: '/earth_normal_2048.jpg',
      bumpMap: undefined,
      specularMap: '/earth_specular_2048.jpg',
      cloudsMap: '/earth_clouds_1024.png',
    });
  });

  it('传入绝对 CDN URL 并自动去除单/多尾斜杠与首尾空白', () => {
    expect(
      resolveGlobeTextures(undefined, '  https://cdn.example.com/earth///  '),
    ).toEqual({
      map: 'https://cdn.example.com/earth/earth_atmos_2048.jpg',
      normalMap: 'https://cdn.example.com/earth/earth_normal_2048.jpg',
      bumpMap: undefined,
      specularMap: 'https://cdn.example.com/earth/earth_specular_2048.jpg',
      cloudsMap: 'https://cdn.example.com/earth/earth_clouds_1024.png',
    });

    expect(resolveGlobeTextures(undefined, 'https://cdn.example.com/')).toEqual(
      {
        map: 'https://cdn.example.com/earth_atmos_2048.jpg',
        normalMap: 'https://cdn.example.com/earth_normal_2048.jpg',
        bumpMap: undefined,
        specularMap: 'https://cdn.example.com/earth_specular_2048.jpg',
        cloudsMap: 'https://cdn.example.com/earth_clouds_1024.png',
      },
    );
  });

  it('支持 textures 单项覆写（含标准名与历史 *Url 别名）与 bumpMap 指定', () => {
    expect(
      resolveGlobeTextures(
        {
          map: 'https://custom.cdn/day.jpg',
          bumpMap: '/textures/earth/earth_bump.jpg',
          cloudsUrl: '/textures/earth/custom_clouds.png',
        },
        '/textures/earth',
      ),
    ).toEqual({
      map: 'https://custom.cdn/day.jpg',
      normalMap: '/textures/earth/earth_normal_2048.jpg',
      bumpMap: '/textures/earth/earth_bump.jpg',
      specularMap: '/textures/earth/earth_specular_2048.jpg',
      cloudsMap: '/textures/earth/custom_clouds.png',
    });
  });

  it('支持整体禁用（false / null）与单项禁用（false / null / 空串）', () => {
    expect(resolveGlobeTextures(false, '/textures/earth')).toEqual({
      map: undefined,
      normalMap: undefined,
      bumpMap: undefined,
      specularMap: undefined,
      cloudsMap: undefined,
    });
    expect(resolveGlobeTextures(null, 'https://cdn.example.com/earth')).toEqual(
      {
        map: undefined,
        normalMap: undefined,
        bumpMap: undefined,
        specularMap: undefined,
        cloudsMap: undefined,
      },
    );

    expect(
      resolveGlobeTextures(
        {
          cloudsMap: false,
          specularMap: null,
          normalMap: '   ',
        },
        '/textures/earth',
      ),
    ).toEqual({
      map: '/textures/earth/earth_atmos_2048.jpg',
      normalMap: undefined,
      bumpMap: undefined,
      specularMap: undefined,
      cloudsMap: undefined,
    });
  });

  it('拦截不安全协议的 textureBaseUrl 与单项覆写 URL', () => {
    expect(resolveGlobeTextures(undefined, 'javascript:alert(1)')).toEqual({
      map: undefined,
      normalMap: undefined,
      bumpMap: undefined,
      specularMap: undefined,
      cloudsMap: undefined,
    });

    // 不安全覆写不静默回退到 baseUrl，防止绕过校验
    expect(
      resolveGlobeTextures(
        { map: 'file:///etc/passwd', cloudsMap: 'ftp://bad.host/c.png' },
        '/textures/earth',
      ),
    ).toEqual({
      map: undefined,
      normalMap: '/textures/earth/earth_normal_2048.jpg',
      bumpMap: undefined,
      specularMap: '/textures/earth/earth_specular_2048.jpg',
      cloudsMap: undefined,
    });
  });
});
