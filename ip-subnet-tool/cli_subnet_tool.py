#!/usr/bin/env python3
import argparse
from backend.subnet_logic import calculate_subnet, split_network, vlsm_allocation
from rich.console import Console
from rich.table import Table
from rich.panel import Panel
from rich import print as rprint

console = Console()

def display_subnet_info(result):
    """Display subnet information in rich format"""
    data = result['data']
    
    # Main info table
    table = Table(title="Subnet Information", style="cyan")
    table.add_column("Property", style="bold green")
    table.add_column("Value", style="yellow")
    
    table.add_row("Network Address", data['network_address'])
    table.add_row("Broadcast Address", data['broadcast_address'])
    table.add_row("CIDR", f"/{data['cidr']}")
    table.add_row("Subnet Mask", data['subnet_mask'])
    table.add_row("Wildcard Mask", data['wildcard_mask'])
    table.add_row("IP Class", data['ip_class'])
    table.add_row("Total Hosts", str(data['total_hosts']))
    table.add_row("Usable Hosts", str(data['usable_hosts']))
    table.add_row("First Usable", data['first_usable'])
    table.add_row("Last Usable", data['last_usable'])
    table.add_row("Private IP", "Yes" if data['is_private'] else "No")
    
    console.print(table)
    
    # Binary panel
    binary_content = f"[bold]IP Binary:[/bold]\n{data['network_binary']}\n\n[bold]Mask Binary:[/bold]\n{data['mask_binary']}"
    console.print(Panel(binary_content, title="Binary Representation", border_style="blue"))

def main():
    parser = argparse.ArgumentParser(description='IP Subnet Calculator CLI Tool')
    parser.add_argument('ip_cidr', help='IP address with CIDR (e.g., 192.168.1.0/24)')
    parser.add_argument('--split', type=int, help='Split network into N subnets')
    parser.add_argument('--vlsm', help='VLSM host requirements (comma-separated, e.g., 50,30,10)')
    
    args = parser.parse_args()
    
    # Calculate main subnet
    result = calculate_subnet(args.ip_cidr)
    
    if not result['success']:
        console.print(f"[red]Error: {result['error']}[/red]")
        return
    
    display_subnet_info(result)
    
    # Handle subnet splitting
    if args.split:
        console.print(f"\n[bold cyan]Splitting into {args.split} subnets...[/bold cyan]\n")
        split_result = split_network(args.ip_cidr, args.split)
        
        if split_result['success']:
            subnets = split_result['data']
            subnet_table = Table(title=f"Subnets (/{split_result['new_cidr']})")
            subnet_table.add_column("Subnet", style="cyan")
            subnet_table.add_column("Network", style="green")
            subnet_table.add_column("CIDR", style="yellow")
            subnet_table.add_column("Usable Hosts", style="magenta")
            
            for subnet in subnets:
                subnet_table.add_row(
                    str(subnet['subnet_id']),
                    subnet['network'],
                    subnet['cidr'],
                    str(subnet['usable_hosts'])
                )
            console.print(subnet_table)
    
    # Handle VLSM
    if args.vlsm:
        hosts = [int(h.strip()) for h in args.vlsm.split(',')]
        console.print(f"\n[bold cyan]VLSM Allocation for hosts: {hosts}[/bold cyan]\n")
        vlsm_result = vlsm_allocation(hosts, args.ip_cidr)
        
        if vlsm_result['success']:
            vlsm_table = Table(title="VLSM Allocation")
            vlsm_table.add_column("Required Hosts", style="cyan")
            vlsm_table.add_column("Allocated CIDR", style="green")
            vlsm_table.add_column("Network", style="yellow")
            vlsm_table.add_column("Usable Hosts", style="magenta")
            
            for alloc in vlsm_result['data']:
                vlsm_table.add_row(
                    str(alloc['required_hosts']),
                    alloc['allocated_cidr'],
                    alloc['network'],
                    str(alloc['usable_hosts'])
                )
            console.print(vlsm_table)

if __name__ == '__main__':
    main()