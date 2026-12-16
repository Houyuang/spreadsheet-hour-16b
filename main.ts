import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// 对账门条目原文（993 字符）：逐字内嵌，写盘与 stdout 共用同一字符串，杜绝尾换行漂移。
const reconciliationEntry = "一式对账门：汇总数对不上源表，一律不许发。Google Sheets，A列客户、B列金额，数据A2:B8000共7999行，公式贴D2一格向下溢出：\n=QUERY(A2:B8000,\"select A,sum(B) where A is not null group by A order by A label sum(B) ''\",0)\n例表输入→结果：Mia|120，Leo|80，Mia|30，(空)|50，Leo|20 → Leo|100，Mia|150。验算：B合计300，空名50不入组，100+150=250=300-50，差0。\n何时用：每周汇总7999行流水时用。旧法去重约1200个客户、SUMIF下拉1200行、人工核对约70分钟；此式贴1格、读对账差1次约2分钟，省68分钟。新客户自动成组，退款负数自动抵减。\n错误清单：①超8000行截断=少计，扩A2:B30000同步对账；②B列文本\"120元\"=sum(B)忽略，先VALUE或改纯数字120；③A列空名=金额被where排除，先补客户名；④\"Mia \"尾空格与\"Mia\"分2组，先TRIM源列；⑤D2下方旧值=溢出#REF!，清空D3:E2000再贴；⑥退款写成文本\"-30\"=不抵减，改数字-30。\n对抗验证：注入3处破坏须全抓——空名50对账差=50停发；文本\"120元\"差=120停发；\"Mia \"空格30组数+1停发。漏抓1处禁止发报表，修源表重跑。对账式：SUM(E2:E2000)须等于SUM(B2:B8000)减空名金额；组数须等于COUNTA(UNIQUE(FILTER(A2:A8000,A2:A8000<>\"\")))（空名不计），任一差≠0即停。\n运行规约：每周一09:00贴式，源表只追加；B列2位小数，对账差>0.01=停发，≤0.01舍入放行。发前抽3户：Mia、Leo与金额最大户逐户手算比对，差≥0.01整表停发，差值留档4周。每月重放上月4周，组数金额逐项相等，差1组=改动禁合并。扩容门：到27000行把A2:B30000扩到A2:B60000，对账式与组数式8000同步改60000，漏改=差≠0熔断。E列手填1格，整表作废重贴D2。\n熔断：对账差≠0、组数与去空名客户数差≥1、或源表行数超现行范围上限（扩容前8000、扩容后60000），任一命中，一式对账门不开。";

const ledgerOutputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(ledgerOutputDir, { recursive: true });
writeFileSync(join(ledgerOutputDir, "entry.txt"), reconciliationEntry);
console.error(`reconciliation entry written: ${reconciliationEntry.length} chars -> ${ledgerOutputDir}/entry.txt`);
process.stdout.write(reconciliationEntry);
