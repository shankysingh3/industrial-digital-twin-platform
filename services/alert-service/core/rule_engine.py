from typing import Dict, Any, List, Optional
import json
import operator
from datetime import datetime, timedelta

class RuleEngine:
    """Alert rule evaluation engine with support for various rule types"""
    
    def __init__(self):
        self.rules = {}  # rule_id -> rule mapping
        self.operators = {
            '>': operator.gt,
            '<': operator.lt,
            '>=': operator.ge,
            '<=': operator.le,
            '==': operator.eq,
            '!=': operator.ne,
            'contains': lambda x, y: y in str(x),
            'not_contains': lambda x, y: y not in str(x),
            'starts_with': lambda x, y: str(x).startswith(y),
            'ends_with': lambda x, y: str(x).endswith(y)
        }
    
    def register_rule(self, rule):
        """Register a new rule with the engine"""
        self.rules[rule.rule_id] = rule
    
    def update_rule(self, rule):
        """Update an existing rule"""
        self.rules[rule.rule_id] = rule
    
    def unregister_rule(self, rule_id: int):
        """Remove a rule from the engine"""
        if rule_id in self.rules:
            del self.rules[rule_id]
    
    def evaluate_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate a single rule against a data point"""
        try:
            if rule.rule_type == "threshold":
                return self._evaluate_threshold_rule(rule, data_point)
            elif rule.rule_type == "range":
                return self._evaluate_range_rule(rule, data_point)
            elif rule.rule_type == "pattern":
                return self._evaluate_pattern_rule(rule, data_point)
            elif rule.rule_type == "statistical":
                return self._evaluate_statistical_rule(rule, data_point)
            elif rule.rule_type == "heartbeat":
                return self._evaluate_heartbeat_rule(rule, data_point)
            elif rule.rule_type == "composite":
                return self._evaluate_composite_rule(rule, data_point)
            else:
                return {"triggered": False, "error": f"Unknown rule type: {rule.rule_type}"}
        
        except Exception as e:
            return {"triggered": False, "error": str(e)}
    
    def _evaluate_threshold_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate threshold-based rules (e.g., temperature > 85°C)"""
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        metric_name = conditions.get("metric")
        threshold_value = conditions.get("threshold")
        operator_str = conditions.get("operator", ">")
        
        if not metric_name or threshold_value is None:
            return {"triggered": False, "error": "Invalid threshold rule configuration"}
        
        current_value = data_point.get(metric_name)
        if current_value is None:
            return {"triggered": False, "error": f"Metric '{metric_name}' not found in data point"}
        
        try:
            current_value = float(current_value)
            threshold_value = float(threshold_value)
        except (ValueError, TypeError):
            return {"triggered": False, "error": "Non-numeric values in threshold comparison"}
        
        op_func = self.operators.get(operator_str)
        if not op_func:
            return {"triggered": False, "error": f"Unknown operator: {operator_str}"}
        
        triggered = op_func(current_value, threshold_value)
        
        return {
            "triggered": triggered,
            "message": f"{metric_name} {operator_str} {threshold_value} (current: {current_value})",
            "details": {
                "metric": metric_name,
                "current_value": current_value,
                "threshold": threshold_value,
                "operator": operator_str
            }
        }
    
    def _evaluate_range_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate range-based rules (e.g., 20 < pH < 80)"""
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        metric_name = conditions.get("metric")
        min_value = conditions.get("min")
        max_value = conditions.get("max")
        
        if not metric_name or min_value is None or max_value is None:
            return {"triggered": False, "error": "Invalid range rule configuration"}
        
        current_value = data_point.get(metric_name)
        if current_value is None:
            return {"triggered": False, "error": f"Metric '{metric_name}' not found in data point"}
        
        try:
            current_value = float(current_value)
            min_value = float(min_value)
            max_value = float(max_value)
        except (ValueError, TypeError):
            return {"triggered": False, "error": "Non-numeric values in range comparison"}
        
        # Trigger if value is outside the acceptable range
        triggered = current_value < min_value or current_value > max_value
        
        return {
            "triggered": triggered,
            "message": f"{metric_name} outside range [{min_value}, {max_value}] (current: {current_value})",
            "details": {
                "metric": metric_name,
                "current_value": current_value,
                "min_threshold": min_value,
                "max_threshold": max_value
            }
        }
    
    def _evaluate_pattern_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate pattern-based rules (e.g., error messages containing specific text)"""
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        field_name = conditions.get("field")
        pattern = conditions.get("pattern")
        operator_str = conditions.get("operator", "contains")
        
        if not field_name or not pattern:
            return {"triggered": False, "error": "Invalid pattern rule configuration"}
        
        current_value = data_point.get(field_name)
        if current_value is None:
            return {"triggered": False, "error": f"Field '{field_name}' not found in data point"}
        
        op_func = self.operators.get(operator_str)
        if not op_func:
            return {"triggered": False, "error": f"Unknown operator: {operator_str}"}
        
        triggered = op_func(current_value, pattern)
        
        return {
            "triggered": triggered,
            "message": f"{field_name} {operator_str} '{pattern}' (current: {current_value})",
            "details": {
                "field": field_name,
                "current_value": current_value,
                "pattern": pattern,
                "operator": operator_str
            }
        }
    
    def _evaluate_statistical_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate statistical rules (e.g., moving average, standard deviation)"""
        # This would require historical data - simplified for now
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        return {
            "triggered": False,
            "message": "Statistical rules require historical data implementation",
            "details": {"type": "statistical", "conditions": conditions}
        }
    
    def _evaluate_heartbeat_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate heartbeat/communication rules (e.g., no data received in X minutes)"""
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        timeout_minutes = conditions.get("timeout_minutes", 5)
        last_timestamp = data_point.get("timestamp")
        
        if not last_timestamp:
            return {"triggered": False, "error": "No timestamp in data point for heartbeat evaluation"}
        
        try:
            if isinstance(last_timestamp, str):
                last_time = datetime.fromisoformat(last_timestamp.replace('Z', '+00:00'))
            else:
                last_time = last_timestamp
            
            time_diff = datetime.utcnow() - last_time.replace(tzinfo=None)
            triggered = time_diff > timedelta(minutes=timeout_minutes)
            
            return {
                "triggered": triggered,
                "message": f"No data received for {time_diff.total_seconds()/60:.1f} minutes (timeout: {timeout_minutes})",
                "details": {
                    "last_timestamp": last_timestamp,
                    "timeout_minutes": timeout_minutes,
                    "minutes_since_last": time_diff.total_seconds() / 60
                }
            }
        
        except Exception as e:
            return {"triggered": False, "error": f"Error parsing timestamp: {str(e)}"}
    
    def _evaluate_composite_rule(self, rule, data_point: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate composite rules (multiple conditions with AND/OR logic)"""
        conditions = json.loads(rule.conditions) if isinstance(rule.conditions, str) else rule.conditions
        
        sub_rules = conditions.get("rules", [])
        logic_operator = conditions.get("operator", "AND").upper()
        
        if not sub_rules:
            return {"triggered": False, "error": "No sub-rules defined for composite rule"}
        
        results = []
        for sub_rule in sub_rules:
            # Create temporary rule object for evaluation
            temp_rule = type('TempRule', (), {
                'rule_type': sub_rule.get('type'),
                'conditions': sub_rule.get('conditions', {})
            })()
            
            result = self.evaluate_rule(temp_rule, data_point)
            results.append(result.get("triggered", False))
        
        if logic_operator == "AND":
            triggered = all(results)
        elif logic_operator == "OR":
            triggered = any(results)
        else:
            return {"triggered": False, "error": f"Unknown logic operator: {logic_operator}"}
        
        return {
            "triggered": triggered,
            "message": f"Composite rule ({logic_operator}) evaluated",
            "details": {
                "sub_results": results,
                "operator": logic_operator,
                "sub_rule_count": len(sub_rules)
            }
        }
    
    def evaluate_all_rules(self, data_point: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Evaluate all registered rules against a data point"""
        results = []
        
        for rule_id, rule in self.rules.items():
            if not rule.enabled:
                continue
            
            # Check if rule applies to this asset
            if rule.asset_id and rule.asset_id != data_point.get("asset_id"):
                continue
            
            result = self.evaluate_rule(rule, data_point)
            result["rule_id"] = rule_id
            result["rule_name"] = getattr(rule, 'rule_name', f'Rule {rule_id}')
            
            results.append(result)
        
        return results