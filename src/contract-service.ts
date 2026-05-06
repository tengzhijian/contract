import { getAaarPool, getAaarTestPool, mssql } from './db.js';

export interface ContractInfo {
  produceNo: string;
  deliverydate: string | null;
  预计发货日期: string | null;
  发货计划日期: string | null;
  采购最迟预计到厂日期: string | null;
  采购单据是否开齐: string;
  采购全到齐: string;
  外协最迟预计到厂日期: string | null;
  外协单据是否开齐: string;
  外协全到齐: string;
  自动排产日期: string | null;
  装配所需天数: number;
  工时完成率: string;
}

export interface PurchaseInfo {
  purchaseType: string;
  mName: string;
  model: string;
  material: string;
  spec: string;
  pcDate: string | null;
  biller: string;
}

export interface UnfinishedWork {
  scbh: string;
  ljmc: string;
  ljth: string;
  billNumber: string;
  cappno: string;
  cappname: string;
  worktype: string;
  empname: string;
  lsbm: string;
  planstart: string;
  planend: string;
  优先级分数: number | null;
}

export interface CappmInfo {
  生产编号: string;
  名称: string;
  型号: string;
  数量: number;
  随工卡号: string;
  落实部门: string;
  排产开始日期: string;
  排产结束日期: string;
}

// 查询合同列表
export async function queryContractList(produceNo?: string): Promise<ContractInfo[]> {
  const pool = await getAaarPool();

  let query = `SELECT dTime, produceNo, 预计发货日期, 发货计划日期, 采购最迟预计到厂日期,
               采购单据是否开齐, 采购全到齐, 外协最迟预计到厂日期, 外协单据是否开齐,
               外协全到齐, D.planend as 自动排产日期, 装配所需天数,
               CASE WHEN C.deliverydate IS NULL THEN DATEADD(DAY, B.交货期, B.生效日期) ELSE C.deliverydate END as deliverydate
               FROM t_contractExpectedDeliveryDate A
               INNER JOIN t_contract B ON A.produceNo = B.生产编号
               LEFT JOIN (SELECT connumber, max(deliverydate) as deliverydate FROM t_contractdeliverydate
                         WHERE nums IN (SELECT MAX(nums) AS nums FROM t_contractdeliverydate GROUP BY connumber)
                         GROUP BY connumber) C ON B.合同编号 = C.connumber
               LEFT JOIN (SELECT T4.scbh, MAX(T1.planend) AS planend
                         FROM t_capp_task_planstart3 T1
                         INNER JOIN t_capp_task T2 ON T1.cappno = T2.cappno
                         INNER JOIN t_capp_d T3 ON T2.cappdnums = T3.cappdnums
                         INNER JOIN t_capp_m T4 ON T3.nums = T4.nums
                         WHERE T3.cappname IN (SELECT worktype FROM t_deliveryDate_worktype)
                         GROUP BY T4.scbh) D ON A.produceNo = D.scbh
               WHERE 1=1`;

  if (produceNo) {
    query += ` AND A.produceNo LIKE @produceNo`;
  }

  const request = pool.request();
  if (produceNo) {
    request.input('produceNo', mssql.VarChar, `%${produceNo}%`);
  }

  const result = await request.query(query);

  // 获取计划日期
  const planQuery = `SELECT produceNo, plandate FROM t_delivery_print WHERE planStatus = '计划未完成'`;
  const planResult = await pool.request().query(planQuery);
  const planDates: Record<string, Date> = {};
  planResult.recordset.forEach((p: any) => {
    planDates[p.produceNo] = p.plandate;
  });

  // 计算工时完成率
  const workHourRates: Record<string, string> = {};
  for (const row of result.recordset) {
    const workHourResult = await pool.request()
      .input('scbh', mssql.VarChar, row.produceNo)
      .execute('pr_countWorkingHour');

    if (workHourResult.recordset.length > 0) {
      const record = workHourResult.recordset[0];
      if (record.finishtime === null || record.finishtime === undefined) {
        workHourRates[row.produceNo] = '0';
      } else {
        const rt = record.rt || 0;
        workHourRates[row.produceNo] = rt === 0 ? '0' : (rt * 100).toFixed(1) + '%';
      }
    } else {
      workHourRates[row.produceNo] = '0';
    }
  }

  // 处理数据
  const data = result.recordset.map((row: any) => {
    const item: ContractInfo = {
      produceNo: row.produceNo,
      deliverydate: row.deliverydate ? formatDate(row.deliverydate) : null,
      预计发货日期: null,
      发货计划日期: planDates[row.produceNo] ? formatDate(planDates[row.produceNo]) : null,
      采购最迟预计到厂日期: row.采购最迟预计到厂日期 ? formatDate(row.采购最迟预计到厂日期) : null,
      采购单据是否开齐: row.采购单据是否开齐,
      采购全到齐: row.采购全到齐,
      外协最迟预计到厂日期: row.外协最迟预计到厂日期 ? formatDate(row.外协最迟预计到厂日期) : null,
      外协单据是否开齐: row.外协单据是否开齐,
      外协全到齐: row.外协全到齐,
      自动排产日期: row.自动排产日期 ? formatDate(row.自动排产日期) : null,
      装配所需天数: row.装配所需天数 || 0,
      工时完成率: workHourRates[row.produceNo] || '0',
    };

    // 计算预计发货日期
    if (item.发货计划日期) {
      item.预计发货日期 = null; // 有发货计划日期时，预计发货日期为空（按发货计划日期发）
    } else {
      const purchaseDate = item.采购最迟预计到厂日期 ? new Date(item.采购最迟预计到厂日期) : new Date('1900-01-01');
      const outsourceDate = item.外协最迟预计到厂日期 ? new Date(item.外协最迟预计到厂日期) : new Date('1900-01-01');
      const planDate = item.自动排产日期 ? new Date(item.自动排产日期) : new Date('1900-01-01');

      let maxDate = purchaseDate > outsourceDate ? purchaseDate : outsourceDate;
      maxDate = maxDate > planDate ? maxDate : planDate;

      const assemblyDays = item.装配所需天数 || 0;
      const estimatedDate = new Date(maxDate);
      estimatedDate.setDate(estimatedDate.getDate() + assemblyDays);

      if (estimatedDate <= new Date()) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        item.预计发货日期 = formatDate(tomorrow);
      } else {
        item.预计发货日期 = formatDate(estimatedDate);
      }
    }

    return item;
  });

  return data;
}

// 查询采购/外协未到货清单
export async function queryPurchaseList(produceNo: string): Promise<PurchaseInfo[]> {
  const pool = await getAaarPool();

  const query = `SELECT '标准件' as purchaseType, A.mName, A.model, A.material, A.spec, A.pcDate, B.biller
                 FROM aaarTest..sbPurchaseSub A
                 INNER JOIN aaarTest..sbPurchaseMain B ON A.planNo = B.planNo
                 WHERE A.num > A.okNum AND A.produceNo = @produceNo
                 AND A.mName NOT LIKE '%木箱%' AND A.mName NOT LIKE '%木盒%'
                 AND A.mName NOT LIKE '%木料%' AND A.mName NOT LIKE '%木条%'
                 AND A.mName NOT LIKE '%木架%' AND A.mName NOT LIKE '%木板%'
                 AND A.mName NOT LIKE '%箱盖%' AND A.mName NOT LIKE '%斜木%'
                 AND A.mName NOT LIKE '%三合板%' AND A.mName NOT LIKE '%边板%'
                 AND A.mName NOT LIKE '%盖板%' AND A.mName NOT LIKE '%盖子%'
                 AND A.mName NOT LIKE '%方木%' AND A.mName NOT LIKE '%木柜%'
                 AND A.mName NOT LIKE '%托盘%'
                 UNION ALL
                 SELECT '外协' as purchaseType, A.mName, A.model, A.material, A.spec, A.pcDate, B.biller
                 FROM aaarTest..scOutsourcingSub A
                 INNER JOIN aaarTest..scOutsourcingMain B ON A.planNo = B.planNo
                 WHERE A.num > A.okNum AND A.produceNo = @produceNo
                 AND listid NOT IN (SELECT listid FROM aaar..t_applyBuy_d a
                                     INNER JOIN aaar..t_applyBuy_m b ON a.applyid = b.applyID
                                     WHERE b.applyCategory = 4)`;

  const result = await pool.request()
    .input('produceNo', mssql.VarChar, produceNo)
    .query(query);

  return result.recordset.map((row: any) => ({
    ...row,
    pcDate: row.pcDate ? formatDate(row.pcDate) : null,
  }));
}

// 查询未完成工序
export async function queryUnfinishedWork(produceNo: string): Promise<{ data: UnfinishedWork[]; billNumber?: string }> {
  const pool = await getAaarPool();

  const query = `SELECT TOP 1 S1.billNumber FROM
                 (SELECT D.billNumber, MAX(A.planend) AS planend
                  FROM t_capp_task_planstart3 A
                  INNER JOIN t_capp_task B ON A.cappno = B.cappno
                  INNER JOIN t_capp_d C ON B.cappdnums = C.cappdnums
                  INNER JOIN t_capp_m D ON C.nums = D.nums
                  WHERE D.scbh = @produceNo AND B.worktype IN (SELECT worktype FROM t_deliveryDate_worktype)
                  GROUP BY D.billNumber) S1
                 ORDER BY S1.planend DESC`;

  const result = await pool.request()
    .input('produceNo', mssql.VarChar, produceNo)
    .query(query);

  if (result.recordset.length > 0) {
    const billNumber = result.recordset[0].billNumber;

    const detailQuery = `SELECT A.scbh, A.ljmc, A.ljth, A.billNumber, C.cappno, B.cappname, C.worktype, D.empname, B.lsbm,
                        CONVERT(varchar, E.planstart, 120) as planstart,
                        CONVERT(varchar, E.planend, 120) as planend,
                        s.taskscore as 优先级分数
                        FROM t_capp_m A
                        INNER JOIN t_capp_d B ON A.nums = B.nums
                        INNER JOIN t_capp_task C ON B.cappdnums = C.cappdnums
                        INNER JOIN t_employee_new D ON C.empnum = D.empnum
                        INNER JOIN (SELECT T1.cappno, T1.planstart, T1.planend, T1.empname
                                    FROM t_capp_task_planstart3 T1
                                    INNER JOIN (SELECT cappno, MAX(planend) as planend
                                               FROM t_capp_task_planstart3
                                               GROUP BY cappno) T2 ON T1.cappno = T2.cappno AND T1.planend = T2.planend) E ON C.cappno = E.cappno
                        LEFT JOIN t_capp_task_score s ON C.cappno = s.cappno
                        WHERE A.billNumber = @billNumber`;

    const detailResult = await pool.request()
      .input('billNumber', mssql.VarChar, billNumber)
      .query(detailQuery);

    return { data: detailResult.recordset, billNumber };
  }

  return { data: [] };
}

// 查询随工卡排产情况
export async function queryCappmList(produceNo: string): Promise<CappmInfo[]> {
  const pool = await getAaarPool();

  const query = `SELECT t2.scbh as 生产编号, t2.ljmc as 名称, t2.ljth as 型号, t2.totnumber as 数量,
                 t2.billnumber as 随工卡号, t2.lsbm as 落实部门,
                 CONVERT(varchar, t1.planstart, 120) as 排产开始日期,
                 CONVERT(varchar, t1.planend, 120) as 排产结束日期
                 FROM (SELECT nums, MIN(planstart) as planstart, MAX(planend) as planend
                       FROM t_capp_task_planstart3 a
                       INNER JOIN t_capp_task b ON a.cappno = b.cappno
                       GROUP BY nums) t1
                 INNER JOIN t_capp_m t2 ON t1.nums = t2.nums
                 WHERE t2.scbh = @produceNo`;

  const result = await pool.request()
    .input('produceNo', mssql.VarChar, produceNo)
    .query(query);

  return result.recordset;
}

// 格式化日期
function formatDate(date: Date | string): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
