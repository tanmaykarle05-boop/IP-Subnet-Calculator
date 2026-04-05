import ipaddress
import math

def ip_to_binary(ip_str):
    """Convert IP address to binary string"""
    ip = ipaddress.ip_address(ip_str)
    return '.'.join(f'{int(octet):08b}' for octet in ip.exploded.split('.'))

def calculate_subnet(ip_cidr):
    """
    Calculate all subnet details
    Input: "192.168.1.0/24" or "192.168.1.0/255.255.255.0"
    """
    try:
        # Handle dotted decimal mask
        if '/' in ip_cidr and '.' in ip_cidr.split('/')[1]:
            ip_str, mask_str = ip_cidr.split('/')
            mask = ipaddress.IPv4Address(mask_str)
            cidr = sum(bin(int(octet)).count('1') for octet in mask.exploded.split('.'))
            network = ipaddress.IPv4Network(f"{ip_str}/{cidr}", strict=False)
        else:
            network = ipaddress.IPv4Network(ip_cidr, strict=False)
        
        total_hosts = network.num_addresses
        usable_hosts = total_hosts - 2 if total_hosts > 2 else total_hosts
        
        result = {
            "network_address": str(network.network_address),
            "broadcast_address": str(network.broadcast_address),
            "cidr": network.prefixlen,
            "subnet_mask": str(network.netmask),
            "wildcard_mask": str(network.hostmask),
            "total_hosts": total_hosts,
            "usable_hosts": usable_hosts,
            "first_usable": str(network.network_address + 1) if usable_hosts > 0 else "N/A",
            "last_usable": str(network.broadcast_address - 1) if usable_hosts > 0 else "N/A",
            "ip_class": get_ip_class(str(network.network_address)),
            "is_private": network.is_private,
            "network_binary": ip_to_binary(str(network.network_address)),
            "mask_binary": ip_to_binary(str(network.netmask)),
            "ip_version": network.version
        }
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_ip_class(ip_str):
    """Determine IP class (A, B, C, D, E)"""
    first_octet = int(ip_str.split('.')[0])
    if 1 <= first_octet <= 126:
        return "A"
    elif 128 <= first_octet <= 191:
        return "B"
    elif 192 <= first_octet <= 223:
        return "C"
    elif 224 <= first_octet <= 239:
        return "D (Multicast)"
    elif 240 <= first_octet <= 255:
        return "E (Experimental)"
    return "Unknown"

def split_network(ip_cidr, num_subnets):
    """Split network into equal subnets"""
    try:
        network = ipaddress.IPv4Network(ip_cidr, strict=False)
        new_prefix = network.prefixlen + int(math.log2(num_subnets))
        
        if new_prefix > 32:
            return {"success": False, "error": "Too many subnets requested"}
        
        subnets = list(network.subnets(new_prefix=new_prefix))
        subnet_list = []
        
        for i, subnet in enumerate(subnets):
            subnet_list.append({
                "subnet_id": i + 1,
                "network": str(subnet.network_address),
                "cidr": f"/{subnet.prefixlen}",
                "usable_hosts": subnet.num_addresses - 2,
                "first_usable": str(subnet.network_address + 1),
                "last_usable": str(subnet.broadcast_address - 1),
                "broadcast": str(subnet.broadcast_address)
            })
        
        return {"success": True, "data": subnet_list, "new_cidr": new_prefix}
    except Exception as e:
        return {"success": False, "error": str(e)}

def vlsm_allocation(hosts_list, base_network):
    """
    VLSM: Allocate subnets based on host requirements
    hosts_list: [50, 30, 10, 5] - host counts needed
    base_network: "192.168.1.0/24"
    """
    try:
        hosts_list_sorted = sorted(hosts_list, reverse=True)
        allocations = []
        current_network = ipaddress.IPv4Network(base_network, strict=False)
        current_ip = current_network.network_address
        
        for hosts_needed in hosts_list_sorted:
            # Calculate required CIDR (2^n - 2 >= hosts_needed)
            host_bits = math.ceil(math.log2(hosts_needed + 2))
            cidr = 32 - host_bits
            
            if cidr < current_network.prefixlen:
                return {"success": False, "error": f"Not enough space for {hosts_needed} hosts"}
            
            # Create subnet
            subnet = ipaddress.IPv4Network(f"{current_ip}/{cidr}", strict=False)
            
            allocations.append({
                "required_hosts": hosts_needed,
                "allocated_cidr": f"/{cidr}",
                "network": str(subnet.network_address),
                "broadcast": str(subnet.broadcast_address),
                "usable_hosts": subnet.num_addresses - 2,
                "first_usable": str(subnet.network_address + 1),
                "last_usable": str(subnet.broadcast_address - 1)
            })
            
            # Move to next available IP
            current_ip = subnet.broadcast_address + 1
        
        return {"success": True, "data": allocations}
    except Exception as e:
        return {"success": False, "error": str(e)}

def check_overlap(subnet1, subnet2):
    """Check if two subnets overlap"""
    try:
        net1 = ipaddress.IPv4Network(subnet1, strict=False)
        net2 = ipaddress.IPv4Network(subnet2, strict=False)
        overlap = net1.overlaps(net2)
        return {"success": True, "overlap": overlap}
    except Exception as e:
        return {"success": False, "error": str(e)}