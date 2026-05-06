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
export declare function queryContractList(produceNo?: string): Promise<ContractInfo[]>;
export declare function queryPurchaseList(produceNo: string): Promise<PurchaseInfo[]>;
export declare function queryUnfinishedWork(produceNo: string): Promise<{
    data: UnfinishedWork[];
    billNumber?: string;
}>;
export declare function queryCappmList(produceNo: string): Promise<CappmInfo[]>;
//# sourceMappingURL=contract-service.d.ts.map