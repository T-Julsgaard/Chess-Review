// css-select 5 and cheerio-select 2 still expect the domhandler exports from domutils 3.
export * from "domutils-patched";
export { isTag, isCDATA, isText, isComment, isDocument, hasChildren } from "domhandler";
