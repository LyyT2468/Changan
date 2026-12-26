"""Configure this computer's server-side BaiLian key; never expose it to web."""
import getpass
from pathlib import Path

BASE = Path(__file__).resolve().parent

def update_env(path, updates):
    lines = (path if path.exists() else BASE / '.env.example').read_text(encoding='utf-8-sig').splitlines()
    result = []
    seen = set()
    for line in lines:
        name = line.split('=', 1)[0].strip() if '=' in line and not line.lstrip().startswith('#') else ''
        if name in updates:
            if name not in seen:
                result.append(name + '=' + updates[name])
                seen.add(name)
        else:
            result.append(line)
    for name, value in updates.items():
        if name not in seen:
            result.append(name + '=' + value)
    tmp = path.with_name('.env.tmp')
    tmp.write_text('\n'.join(result) + '\n', encoding='utf-8')
    tmp.replace(path)

def main():
    print('西西 · 百炼服务配置（仅写入本机 .env，不上传）')
    print('请使用团队授权且具有相应模型权限的百炼 API Key。输入时不会显示字符。')
    print('直接回车退出，原配置不变。')
    key = getpass.getpass('API Key: ').strip()
    if not key:
        print('未修改配置。'); return
    if len(key) < 12 or any(c.isspace() for c in key) or any(c in key for c in "'\""):
        print('密钥格式异常，未保存。'); return
    update_env(BASE / '.env', {'DASHSCOPE_API_KEY': key})
    print('已保存本机 .env。请关闭原服务，再运行 start-v13.cmd。')
    print('首次真实问答才能确认密钥、网络、模型权限是否可用。')

if __name__ == '__main__':
    main()
