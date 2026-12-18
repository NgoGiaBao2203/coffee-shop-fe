import { Layout, type MenuProps } from 'antd';
import { NavMenu } from './NavMenu';

const { Sider } = Layout;

interface SideBarProps {
  items: MenuProps['items'];
  collapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  onBreakpoint?: (broken: boolean) => void;
}

// Desktop / tablet navigation; below "lg" it collapses to an icon rail with tooltips
export function SideBar({ items, collapsed = false, onCollapse, onBreakpoint }: SideBarProps) {
  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      breakpoint="lg"
      onBreakpoint={onBreakpoint}
      theme="light"
      className="sticky! top-16 h-[calc(100vh-64px)] self-start shadow-md! flex flex-col"
    >
      <NavMenu items={items} collapsed={collapsed} />
    </Sider>
  );
}
